// ==UserScript==
// @name         Shoptet administrace – marže podle země
// @namespace    local.shoptet.margin
// @version      1.8.0
// @description  Počítá marže, kontroluje 30denní odstup akcí a hromadně nastavuje běžné i akční ceny.
// @author       webpavlik-cpu
// @license      MIT
// @homepageURL  https://github.com/webpavlik-cpu/shoptet-marze
// @supportURL   https://github.com/webpavlik-cpu/shoptet-marze/issues
// @updateURL    https://raw.githubusercontent.com/webpavlik-cpu/shoptet-marze/main/shoptet-marze.user.js
// @downloadURL  https://raw.githubusercontent.com/webpavlik-cpu/shoptet-marze/main/shoptet-marze.user.js
// @match        *://*/admin/ceny*
// @match        *://*/admin/produkty-detail/*
// @grant        none
// ==/UserScript==

(() => {
  'use strict';

  // ZDE UPRAVUJTE ZEMĚ, ZÁLOŽNÍ SAZBY DPH A PŘIŘAZENÍ DOMÉN.
  // Režim „včetně/bez DPH“ i sazbu skript přednostně čte ze sloupců DPH v každém řádku.
  const COUNTRIES = {
    CZ: { label: 'Česko',    vat: 21, locale: 'cs-CZ', currency: 'CZK', actionPriceDecimals: 0, discountStep: 1 },
    PL: { label: 'Polsko',   vat: 23, locale: 'pl-PL', currency: 'PLN', actionPriceDecimals: 2, discountStep: 0.1 },
    DE: { label: 'Německo',  vat: 19, locale: 'de-DE', currency: 'EUR', actionPriceDecimals: 2, discountStep: 0.1 },
    AT: { label: 'Rakousko', vat: 20, locale: 'de-AT', currency: 'EUR', actionPriceDecimals: 2, discountStep: 0.1 },
  };

  const DOMAIN_RULES = [
    { suffix: '.cz', label: 'CZ e-shop', defaultCountry: 'CZ', countries: ['CZ'] },
    { suffix: '.pl', label: 'PL e-shop', defaultCountry: 'PL', countries: ['PL'] },
    // Na .at lze přepnout záložní sazbu AT/DE pro případ, že údaj ve sloupci DPH chybí.
    { suffix: '.at', label: 'AT/DE e-shop', defaultCountry: 'AT', countries: ['AT', 'DE'] },
  ];

  // Limity ruční kontroly marží. Upravte podle sortimentu.
  const MARGIN_CHECK = {
    lowMargin: 15,             // vždy upozornit pod touto marží
    highMargin: 90,            // vždy upozornit nad touto marží
    outlierMultiplier: 3,      // citlivost statistické odchylky (vyšší = méně upozornění)
    minDeviationPoints: 10,    // ignorovat malé rozdíly od typické marže
  };

  // Počet dní, které mají uplynout od data „Akce do“, aby se zobrazil zelený stav OK.
  const ACTION_COOLDOWN_DAYS = 30;

  const domainRule = DOMAIN_RULES.find((rule) => location.hostname.toLowerCase().endsWith(rule.suffix)) || {
    label: location.hostname,
    defaultCountry: 'CZ',
    countries: Object.keys(COUNTRIES),
  };
  const STORAGE_KEY = `tm-shoptet-margin-country:${location.hostname}`;
  const VISIBILITY_KEY = `tm-shoptet-margin-hidden:${location.hostname}`;
  const TARGET_MARGIN_KEY = `tm-shoptet-target-margin:${location.hostname}`;
  const TARGET_DISCOUNT_KEY = `tm-shoptet-target-discount:${location.hostname}`;
  let activeCountry = localStorage.getItem(STORAGE_KEY) || domainRule.defaultCountry;
  let marginsHidden = localStorage.getItem(VISIBILITY_KEY) === '1';
  let targetMargin = parsePrice(localStorage.getItem(TARGET_MARGIN_KEY)) ?? 50;
  let targetDiscount = parsePrice(localStorage.getItem(TARGET_DISCOUNT_KEY)) ?? 20;
  if (!domainRule.countries.includes(activeCountry)) activeCountry = domainRule.defaultCountry;

  function formatMoney(value) {
    return new Intl.NumberFormat(COUNTRIES[activeCountry].locale, {
      maximumFractionDigits: 0,
    }).format(value);
  }

  function parsePrice(rawValue) {
    if (rawValue == null || rawValue === '') return null;

    // Podporuje „1 999“, „1.999,50“, „1999.50“ i nezlomitelné mezery.
    let value = String(rawValue)
      .replace(/[\s\u00a0\u202f]/g, '')
      .replace(/[^\d,.-]/g, '');

    if (value.includes(',') && value.includes('.')) {
      value = value.lastIndexOf(',') > value.lastIndexOf('.')
        ? value.replace(/\./g, '').replace(',', '.')
        : value.replace(/,/g, '');
    } else if (value.includes(',')) {
      value = value.replace(',', '.');
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  function getInput(row, fieldName, id) {
    return row.querySelector(`input[name="${fieldName}.${CSS.escape(id)}"]`);
  }

  function getResult(input, type) {
    if (!input) return null;
    const cell = input.closest('td');
    let result = cell?.querySelector(`.tm-margin-${type}`);
    if (!result) {
      result = document.createElement('div');
      result.className = `tm-margin-result tm-margin-${type}`;
      cell?.append(result);
    }
    return result;
  }

  function formatInputPrice(value, decimals = 2) {
    const factor = 10 ** decimals;
    return (Math.round(value * factor) / factor)
      .toFixed(decimals)
      .replace(/\.00$/, '')
      .replace(/(\.\d)0$/, '$1')
      .replace('.', ',');
  }

  function currentPriceSettings() {
    return COUNTRIES[activeCountry];
  }

  function normalizeRequestedDiscount(discount) {
    return currentPriceSettings().discountStep === 1 ? Math.round(discount) : discount;
  }

  function closestPriceWithDisplayedDiscount(regularPrice, exactPrice, targetDisplayedDiscount, decimals) {
    const factor = 10 ** decimals;
    const candidates = [...new Set([
      Math.floor(exactPrice * factor + 1e-9) / factor,
      Math.ceil(exactPrice * factor - 1e-9) / factor,
    ])]
      .filter((price) => price >= 0)
      .filter((price) => displayedDiscountPercent(((regularPrice - price) / regularPrice) * 100) === targetDisplayedDiscount)
      .sort((a, b) => Math.abs(a - exactPrice) - Math.abs(b - exactPrice));
    return candidates[0] ?? null;
  }

  function calculateActionPriceForDiscount(regularPrice, requestedDiscount) {
    const settings = currentPriceSettings();
    const discount = normalizeRequestedDiscount(requestedDiscount);
    const exactPrice = regularPrice * (1 - discount / 100);

    if (settings.actionPriceDecimals !== 0) {
      return { value: exactPrice, decimals: settings.actionPriceDecimals, discount, usedWholePrice: false, fallback: false };
    }

    const targetDisplayedDiscount = displayedDiscountPercent(discount);
    const wholePrice = closestPriceWithDisplayedDiscount(regularPrice, exactPrice, targetDisplayedDiscount, 0);

    if (wholePrice != null) {
      return { value: wholePrice, decimals: 0, discount, usedWholePrice: true, fallback: false };
    }

    // U velmi nízkých cen nemusí existovat žádná celá částka, která zobrazí
    // požadované procento. V takovém případě mají přednost správná procenta.
    const decimalPrice = closestPriceWithDisplayedDiscount(regularPrice, exactPrice, targetDisplayedDiscount, 2);
    return { value: decimalPrice ?? exactPrice, decimals: 2, discount, usedWholePrice: false, fallback: true };
  }

  function setShoptetInputValue(input, value) {
    const nativeSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
    nativeSetter?.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function getDiscountInput(row, actionInput) {
    if (!actionInput) return null;
    const cell = actionInput.closest('td');
    let control = cell?.querySelector('.tm-discount-control');
    if (!control) {
      control = document.createElement('label');
      control.className = 'tm-discount-control';
      control.innerHTML = '<span>🔥</span><input class="tm-discount-input" type="number" min="0" max="100" inputmode="decimal"><span>%</span>';
      cell?.prepend(control);

      const discountInput = control.querySelector('.tm-discount-input');
      discountInput.addEventListener('input', () => {
        const requestedDiscount = parsePrice(discountInput.value);
        const regularInput = row.querySelector('input[name^="price."]');
        const regularPrice = parsePrice(regularInput?.value);
        const valid = requestedDiscount != null && requestedDiscount >= 0 && requestedDiscount <= 100 && regularPrice != null && regularPrice > 0;
        discountInput.classList.toggle('tm-discount-invalid', !valid && discountInput.value !== '');
        if (!valid) return;

        const calculation = calculateActionPriceForDiscount(regularPrice, requestedDiscount);
        control.title = calculation.fallback
          ? `Pro ${currentPriceSettings().currency} nelze u této nízké ceny dosáhnout slevy ${calculation.discount} % celou částkou. Byly ponechány haléře.`
          : calculation.usedWholePrice
            ? `Akční cena je pro ${currentPriceSettings().currency} nastavena na celé číslo.`
            : '';
        setShoptetInputValue(actionInput, formatInputPrice(calculation.value, calculation.decimals));
      });
      discountInput.addEventListener('change', () => {
        const discount = parsePrice(discountInput.value);
        if (discount != null && currentPriceSettings().discountStep === 1) {
          discountInput.value = String(Math.round(discount));
        }
      });
    }
    const discountInput = control?.querySelector('.tm-discount-input') || null;
    if (discountInput) discountInput.step = String(currentPriceSettings().discountStep);
    return discountInput;
  }

  // Zákaznická část Shoptetu zobrazuje slevu jako matematicky zaokrouhlené
  // celé procento. Například 14,996 % se zobrazí jako 15 %.
  function displayedDiscountPercent(discount) {
    return Math.round(discount);
  }

  function isShoptetRowSelected(row) {
    const checkbox = row.querySelector('td.table__cell--massAction input[type="checkbox"]');
    return checkbox?.checked === true || checkbox?.dataset.checked === 'true';
  }

  function parseTaxCell(cell, fallbackVat) {
    const text = cell?.textContent?.trim().toLocaleLowerCase('cs-CZ') || '';
    const rateMatch = text.match(/(\d+(?:[.,]\d+)?)\s*%/);
    const parsedRate = rateMatch ? parsePrice(rateMatch[1]) : null;
    const hasMode = text.includes('včetně') || text.includes('vcetne') || /\bbez\b/.test(text);
    const includesVat = text.includes('včetně') || text.includes('vcetne')
      ? true
      : /\bbez\b/.test(text)
        ? false
        : true;

    return {
      vat: parsedRate ?? fallbackVat,
      includesVat,
      detected: hasMode && parsedRate != null,
    };
  }

  function getRowTaxSettings(row, purchaseInput) {
    const fallback = COUNTRIES[activeCountry];
    const purchaseCell = purchaseInput?.closest('td');
    const actionInput = row.querySelector('input[name^="actionPrice."]');
    const saleVatCell = actionInput?.closest('td')?.nextElementSibling || purchaseCell?.previousElementSibling;
    const purchaseVatCell = purchaseCell?.nextElementSibling;
    return {
      countryLabel: fallback.label,
      sale: parseTaxCell(saleVatCell, fallback.vat),
      purchase: parseTaxCell(purchaseVatCell, fallback.vat),
    };
  }

  function priceWithoutVat(value, tax) {
    return tax.includesVat ? value / (1 + tax.vat / 100) : value;
  }

  function priceFromNet(value, tax) {
    return tax.includesVat ? value * (1 + tax.vat / 100) : value;
  }

  function taxDescription(tax) {
    return `${tax.includesVat ? 'včetně' : 'bez'} ${tax.vat} % DPH${tax.detected ? '' : ' (záložní nastavení)'}`;
  }

  function calculateMargin(saleValue, purchaseValue, taxSettings) {
    if (saleValue == null || saleValue <= 0 || purchaseValue == null) return null;
    const saleNet = priceWithoutVat(saleValue, taxSettings.sale);
    const purchaseNet = priceWithoutVat(purchaseValue, taxSettings.purchase);
    const profitNet = saleNet - purchaseNet;
    return {
      saleNet,
      purchaseNet,
      profitNet,
      margin: (profitNet / saleNet) * 100,
      markup: purchaseNet > 0 ? (profitNet / purchaseNet) * 100 : null,
    };
  }

  function marginTooltip(calculation, taxSettings, priceType) {
    return [
      `Výpočet z ${priceType}`,
      `Prodejní cena: ${taxDescription(taxSettings.sale)}`,
      `Nákupní cena: ${taxDescription(taxSettings.purchase)}`,
      `Prodej bez DPH: ${calculation.saleNet.toFixed(2)}`,
      `Nákup bez DPH: ${calculation.purchaseNet.toFixed(2)}`,
      `Čistý zisk: ${calculation.profitNet.toFixed(2)}`,
      `Marže: ${calculation.margin.toFixed(2)} %`,
      `Přirážka: ${calculation.markup == null ? '—' : `${calculation.markup.toFixed(2)} %`}`,
    ].join('\n');
  }

  function parseAdminDate(rawValue) {
    const value = String(rawValue || '').trim();
    if (!value) return null;

    let match = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (match) return validLocalDate(Number(match[1]), Number(match[2]), Number(match[3]));

    match = value.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/);
    if (match) return validLocalDate(Number(match[3]), Number(match[2]), Number(match[1]));

    return null;
  }

  function validLocalDate(year, month, day) {
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
      ? date
      : null;
  }

  function calendarDayNumber(date) {
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  }

  function formatShortDate(date) {
    return new Intl.DateTimeFormat('cs-CZ').format(date);
  }

  function getActionUntilData(row, productId) {
    const inputs = [...row.querySelectorAll(`input[name="actionUntil.${CSS.escape(productId)}"]`)];
    const rawValue = inputs.map((input) => input.value?.trim()).find(Boolean) || '';
    return {
      cell: inputs.map((input) => input.closest('td')).find(Boolean) || null,
      rawValue,
      date: parseAdminDate(rawValue),
    };
  }

  function updateActionPeriodStatus(row, productId) {
    const actionUntil = getActionUntilData(row, productId);
    if (!actionUntil.cell) return;

    let result = actionUntil.cell.querySelector('.tm-action-period-status');
    if (!result) {
      result = document.createElement('div');
      result.className = 'tm-action-period-status tm-action-period-neutral';
      actionUntil.cell.append(result);
    }

    if (!actionUntil.rawValue) {
      result.textContent = '⚪ 30 dní: —';
      result.className = 'tm-action-period-status tm-action-period-neutral';
      result.title = 'Datum „Akce do“ není vyplněné.';
      return;
    }

    if (!actionUntil.date) {
      result.textContent = '⚠️ Datum nelze přečíst';
      result.className = 'tm-action-period-status tm-action-period-warning';
      result.title = `Skript nerozpoznal datum „Akce do“: ${actionUntil.rawValue}`;
      return;
    }

    const today = new Date();
    const daysSinceEnd = calendarDayNumber(today) - calendarDayNumber(actionUntil.date);
    if (daysSinceEnd <= 0) {
      result.textContent = `🏷️ Akce běží · do ${formatShortDate(actionUntil.date)}`;
      result.className = 'tm-action-period-status tm-action-period-running';
      result.title = daysSinceEnd === 0
        ? 'Akce podle kalendáře končí dnes.'
        : `Akce podle kalendáře končí za ${Math.abs(daysSinceEnd)} dní.`;
      return;
    }

    if (daysSinceEnd >= ACTION_COOLDOWN_DAYS) {
      result.textContent = '✅ 30 dní: OK';
      result.className = 'tm-action-period-status tm-action-period-ok';
      result.title = `Akce skončila ${formatShortDate(actionUntil.date)}. Od konce uplynulo ${daysSinceEnd} dní.`;
    } else {
      result.textContent = `❌ 30 dní: NE (${daysSinceEnd}/${ACTION_COOLDOWN_DAYS})`;
      result.className = 'tm-action-period-status tm-action-period-no';
      result.title = `Akce skončila ${formatShortDate(actionUntil.date)}. Od konce uplynulo jen ${daysSinceEnd} z ${ACTION_COOLDOWN_DAYS} dní.`;
    }
  }

  function updateRow(row) {
    const purchaseInput = row.querySelector('input[name^="purchasePrice."]');
    if (!purchaseInput) return;

    const productId = purchaseInput.name.slice('purchasePrice.'.length);
    const regularInput = getInput(row, 'price', productId);
    const actionInput = getInput(row, 'actionPrice', productId);
    const regularGross = parsePrice(regularInput?.value);
    const actionGross = parsePrice(actionInput?.value);
    const purchaseGross = parsePrice(purchaseInput.value);
    const taxSettings = getRowTaxSettings(row, purchaseInput);
    const regularResult = getResult(regularInput, 'regular');
    const discountInput = getDiscountInput(row, actionInput);
    const actionResult = getResult(actionInput, 'action');
    const regularCalculation = calculateMargin(regularGross, purchaseGross, taxSettings);
    updateActionPeriodStatus(row, productId);

    // Při ruční změně akční ceny dopočítá procento zpět do nové kolonky.
    if (discountInput && document.activeElement !== discountInput) {
      discountInput.value = actionGross != null && actionGross > 0 && regularGross != null && regularGross > 0
        ? String(displayedDiscountPercent(((regularGross - actionGross) / regularGross) * 100))
        : '';
      discountInput.classList.remove('tm-discount-invalid');
    }

    if (regularResult) {
      if (regularCalculation) {
        regularResult.textContent = `Marže ${regularCalculation.margin.toFixed(1)} % · zisk ${formatMoney(regularCalculation.profitNet)}`;
        regularResult.className = `tm-margin-result tm-margin-regular ${regularCalculation.profitNet < 0 ? 'tm-margin-bad' : 'tm-margin-good'}`;
        regularResult.title = marginTooltip(regularCalculation, taxSettings, 'běžné ceny');
      } else {
        regularResult.textContent = 'Marže: —';
        regularResult.className = 'tm-margin-result tm-margin-regular tm-margin-neutral';
        regularResult.title = 'Chybí platná běžná nebo nákupní cena.';
      }
    }

    if (actionResult) {
      const actionCalculation = calculateMargin(actionGross, purchaseGross, taxSettings);
      const hasActionPrice = actionGross != null && actionGross > 0;
      const canCalculateDiscount = hasActionPrice && regularGross != null && regularGross > 0;

      if (actionCalculation && canCalculateDiscount) {
        const discount = ((regularGross - actionGross) / regularGross) * 100;
        const displayedDiscount = displayedDiscountPercent(discount);
        actionResult.textContent = `Sleva ${displayedDiscount} % · marže ${actionCalculation.margin.toFixed(1)} %`;
        actionResult.className = `tm-margin-result tm-margin-action ${actionCalculation.profitNet < 0 ? 'tm-margin-bad' : 'tm-margin-good'}`;
        actionResult.title = [
          `Zaokrouhlená sleva: ${displayedDiscount} %`,
          `Hodnota v poli 🔥: ${displayedDiscount} %`,
          `Přesně vypočtená sleva: ${discount.toFixed(2)} %`,
          marginTooltip(actionCalculation, taxSettings, 'akční ceny'),
        ].join('\n');
      } else if (hasActionPrice) {
        actionResult.textContent = 'Sleva/marže: —';
        actionResult.className = 'tm-margin-result tm-margin-action tm-margin-neutral';
        actionResult.title = 'Pro výpočet chybí platná běžná nebo nákupní cena.';
      } else {
        actionResult.textContent = 'Bez akční ceny';
        actionResult.className = 'tm-margin-result tm-margin-action tm-margin-neutral';
        actionResult.title = 'Po vyplnění akční ceny se zde zobrazí sleva a její marže.';
      }
    }
  }

  function updateAllRows() {
    document.querySelectorAll('tr').forEach(updateRow);
  }

  function setRegularPricesForTargetMargin(scope) {
    updateAllRows();

    const targetInput = document.querySelector('.tm-target-margin-input');
    const requestedMargin = parsePrice(targetInput?.value);
    if (requestedMargin == null || requestedMargin < 0 || requestedMargin >= 100) {
      targetInput?.classList.add('tm-discount-invalid');
      alert('Zadejte cílovou marži od 0 % do méně než 100 %.');
      return;
    }

    targetInput.classList.remove('tm-discount-invalid');
    targetMargin = requestedMargin;
    localStorage.setItem(TARGET_MARGIN_KEY, String(targetMargin));

    const allRows = [...document.querySelectorAll('tr')].filter((row) => row.querySelector('input[name^="purchasePrice."]'));
    const rows = scope === 'selected'
      ? allRows.filter(isShoptetRowSelected)
      : allRows;

    if (!rows.length) {
      alert(scope === 'selected'
        ? 'Nejdříve vyberte alespoň jeden produkt běžným zaškrtávacím políčkem Shoptetu v prvním sloupci.'
        : 'Na této stránce nebyly nalezeny žádné produkty.');
      return;
    }

    const scopeLabel = scope === 'selected' ? `${rows.length} produktů vybraných v Shoptetu` : `všech ${rows.length} produktů na této stránce`;
    if (!confirm(`Nastavit běžnou cenu pro ${scopeLabel} na cílovou marži ${targetMargin.toFixed(1)} %?\n\nCeny se vyplní do formuláře, ale neuloží se automaticky.`)) return;

    let changed = 0;
    let skipped = 0;
    for (const row of rows) {
      const purchaseInput = row.querySelector('input[name^="purchasePrice."]');
      const productId = purchaseInput.name.slice('purchasePrice.'.length);
      const regularInput = getInput(row, 'price', productId);
      const purchaseGross = parsePrice(purchaseInput.value);
      const taxSettings = getRowTaxSettings(row, purchaseInput);

      if (!regularInput || purchaseGross == null || purchaseGross <= 0) {
        skipped += 1;
        continue;
      }

      const purchaseNet = priceWithoutVat(purchaseGross, taxSettings.purchase);
      const regularNet = purchaseNet / (1 - targetMargin / 100);
      const regularGross = priceFromNet(regularNet, taxSettings.sale);
      setShoptetInputValue(regularInput, formatInputPrice(regularGross));
      changed += 1;
    }

    updateAllRows();
    alert(`Běžná cena byla přepočítána u ${changed} produktů.${skipped ? ` Přeskočeno: ${skipped} (chybějící nebo neplatná nákupní cena).` : ''}\n\nPro trvalé zapsání změn použijte tlačítko Uložit v Shoptetu.`);
  }

  function setDiscountsForRows(scope) {
    updateAllRows();

    const discountTargetInput = document.querySelector('.tm-target-discount-input');
    const requestedDiscount = parsePrice(discountTargetInput?.value);
    if (requestedDiscount == null || requestedDiscount < 0 || requestedDiscount >= 100) {
      discountTargetInput?.classList.add('tm-discount-invalid');
      alert('Zadejte slevu od 0 % do méně než 100 %.');
      return;
    }

    discountTargetInput.classList.remove('tm-discount-invalid');
    targetDiscount = normalizeRequestedDiscount(requestedDiscount);
    discountTargetInput.value = String(targetDiscount);
    localStorage.setItem(TARGET_DISCOUNT_KEY, String(targetDiscount));

    const allRows = [...document.querySelectorAll('tr')].filter((row) => row.querySelector('input[name^="purchasePrice."]'));
    const rows = scope === 'selected' ? allRows.filter(isShoptetRowSelected) : allRows;
    if (!rows.length) {
      alert(scope === 'selected'
        ? 'Nejdříve vyberte alespoň jeden produkt běžným zaškrtávacím políčkem Shoptetu v prvním sloupci.'
        : 'Na této stránce nebyly nalezeny žádné produkty.');
      return;
    }

    const scopeLabel = scope === 'selected' ? `${rows.length} produktů vybraných v Shoptetu` : `všech ${rows.length} produktů na této stránce`;
    const discountLabel = currentPriceSettings().discountStep === 1 ? String(targetDiscount) : targetDiscount.toFixed(1);
    if (!confirm(`Nastavit slevu ${discountLabel} % pro ${scopeLabel}?\n\nAkční ceny se vyplní do formuláře, ale neuloží se automaticky.`)) return;

    let changed = 0;
    let skipped = 0;
    for (const row of rows) {
      const regularInput = row.querySelector('input[name^="price."]');
      const actionInput = row.querySelector('input[name^="actionPrice."]');
      const regularPrice = parsePrice(regularInput?.value);
      const discountInput = getDiscountInput(row, actionInput);

      if (!discountInput || regularPrice == null || regularPrice <= 0) {
        skipped += 1;
        continue;
      }

      discountInput.value = String(targetDiscount);
      discountInput.dispatchEvent(new Event('input', { bubbles: true }));
      changed += 1;
    }

    updateAllRows();
    alert(`Sleva a akční cena byly nastaveny u ${changed} produktů.${skipped ? ` Přeskočeno: ${skipped} (chybějící nebo neplatná běžná cena).` : ''}\n\nPro trvalé zapsání změn použijte tlačítko Uložit v Shoptetu.`);
  }

  function median(values) {
    if (!values.length) return null;
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2
      ? sorted[middle]
      : (sorted[middle - 1] + sorted[middle]) / 2;
  }

  function getMarginStatistics(values) {
    const center = median(values);
    if (center == null) return { median: null, limit: Infinity };
    const mad = median(values.map((value) => Math.abs(value - center))) || 0;
    return {
      median: center,
      // 1,4826 převede MAD na robustní obdobu směrodatné odchylky.
      limit: Math.max(MARGIN_CHECK.minDeviationPoints, MARGIN_CHECK.outlierMultiplier * 1.4826 * mad),
    };
  }

  function productName(row, productId) {
    return row.querySelector('a.table__detailLink strong')?.textContent.trim()
      || row.querySelector('a.table__detailLink')?.textContent.trim()
      || `Produkt ${productId}`;
  }

  function marginReasons(margin, statistics) {
    const reasons = [];
    if (margin < 0) reasons.push('záporná marže');
    else if (margin < MARGIN_CHECK.lowMargin) reasons.push(`marže pod ${MARGIN_CHECK.lowMargin} %`);
    if (margin > MARGIN_CHECK.highMargin) reasons.push(`marže nad ${MARGIN_CHECK.highMargin} %`);

    if (statistics.median != null && Math.abs(margin - statistics.median) > statistics.limit) {
      reasons.push(margin < statistics.median
        ? 'výrazně nižší než ostatní produkty'
        : 'výrazně vyšší než ostatní produkty');
    }
    return reasons;
  }

  function showMarginReport(issues, scannedRows, statistics) {
    document.querySelector('#tm-margin-check-report')?.remove();

    const overlay = document.createElement('div');
    overlay.id = 'tm-margin-check-report';
    const dialog = document.createElement('div');
    dialog.className = 'tm-check-dialog';

    const header = document.createElement('div');
    header.className = 'tm-check-header';
    const heading = document.createElement('strong');
    heading.textContent = `Kontrola marží – ${issues.length ? `${issues.length} upozornění` : 'bez anomálií'}`;
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = '×';
    close.title = 'Zavřít';
    close.addEventListener('click', () => overlay.remove());
    header.append(heading, close);

    const summary = document.createElement('p');
    summary.className = 'tm-check-summary';
    summary.textContent = `Zkontrolováno řádků: ${scannedRows}. Typická marže: ${statistics.median == null ? '—' : `${statistics.median.toFixed(1)} %`}. Kontrola zahrnuje pouze aktuálně načtenou stránku tabulky.`;

    const list = document.createElement('div');
    list.className = 'tm-check-list';
    if (!issues.length) {
      const ok = document.createElement('div');
      ok.className = 'tm-check-ok';
      ok.textContent = 'Nebyla nalezena chybějící cena, krajní marže ani výrazná statistická odchylka.';
      list.append(ok);
    } else {
      const categories = [
        { priceType: 'Běžná cena', label: 'Běžné ceny', className: 'tm-check-category-regular' },
        { priceType: 'Akční cena', label: 'Akční ceny', className: 'tm-check-category-action' },
      ];

      for (const category of categories) {
        const categoryIssues = issues.filter((issue) => issue.priceType === category.priceType);
        const section = document.createElement('section');
        section.className = `tm-check-category ${category.className}`;
        const categoryHeading = document.createElement('h3');
        categoryHeading.textContent = `${category.label} (${categoryIssues.length})`;
        section.append(categoryHeading);

        if (!categoryIssues.length) {
          const empty = document.createElement('div');
          empty.className = 'tm-check-category-empty';
          empty.textContent = 'Bez upozornění';
          section.append(empty);
        }

        for (const issue of categoryIssues) {
          const item = document.createElement('button');
          item.type = 'button';
          item.className = 'tm-check-item';
          const title = document.createElement('strong');
          title.textContent = issue.name;
          const detail = document.createElement('span');
          detail.textContent = `${issue.margin == null ? 'Marži nelze spočítat' : `Marže ${issue.margin.toFixed(1)} %`} – ${issue.reasons.join(', ')}`;
          item.append(title, detail);
          item.addEventListener('click', () => {
            overlay.remove();
            issue.row.scrollIntoView({ behavior: 'smooth', block: 'center' });
            issue.row.classList.remove('tm-margin-check-flash');
            requestAnimationFrame(() => issue.row.classList.add('tm-margin-check-flash'));
          });
          section.append(item);
        }
        list.append(section);
      }
    }

    dialog.append(header, summary, list);
    overlay.append(dialog);
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) overlay.remove();
    });
    document.body.append(overlay);
  }

  function runMarginCheck() {
    updateAllRows();
    document.querySelectorAll('.tm-margin-check-anomaly, .tm-margin-check-flash').forEach((row) => {
      row.classList.remove('tm-margin-check-anomaly', 'tm-margin-check-flash');
    });

    const records = [];
    const invalidIssues = [];
    const rows = [...document.querySelectorAll('tr')].filter((row) => row.querySelector('input[name^="purchasePrice."]'));

    for (const row of rows) {
      const purchaseInput = row.querySelector('input[name^="purchasePrice."]');
      const productId = purchaseInput.name.slice('purchasePrice.'.length);
      const regularInput = getInput(row, 'price', productId);
      const actionInput = getInput(row, 'actionPrice', productId);
      const purchaseGross = parsePrice(purchaseInput.value);
      const regularGross = parsePrice(regularInput?.value);
      const actionGross = parsePrice(actionInput?.value);
      const name = productName(row, productId);
      const taxSettings = getRowTaxSettings(row, purchaseInput);
      const regular = calculateMargin(regularGross, purchaseGross, taxSettings);

      if (!regular) {
        invalidIssues.push({ row, name, priceType: 'Běžná cena', margin: null, reasons: ['chybí platná prodejní nebo nákupní cena'] });
      } else {
        records.push({ row, name, priceType: 'Běžná cena', margin: regular.margin });
      }

      if (actionGross != null && actionGross > 0) {
        const action = calculateMargin(actionGross, purchaseGross, taxSettings);
        if (!action) {
          invalidIssues.push({ row, name, priceType: 'Akční cena', margin: null, reasons: ['nelze vypočítat marži'] });
        } else {
          records.push({ row, name, priceType: 'Akční cena', margin: action.margin });
        }
      } else if (actionInput?.value.trim()) {
        invalidIssues.push({ row, name, priceType: 'Akční cena', margin: null, reasons: ['neplatná akční cena'] });
      }
    }

    // Typickou hodnotu určujeme z běžných cen; akční marže kontrolujeme proti stejné základně.
    const statistics = getMarginStatistics(records.filter((record) => record.priceType === 'Běžná cena').map((record) => record.margin));
    const issues = [...invalidIssues];
    for (const record of records) {
      const reasons = marginReasons(record.margin, statistics);
      if (reasons.length) issues.push({ ...record, reasons });
    }

    for (const issue of issues) issue.row.classList.add('tm-margin-check-anomaly');
    showMarginReport(issues, rows.length, statistics);
  }

  function applyVisibility(hidden) {
    marginsHidden = hidden;
    localStorage.setItem(VISIBILITY_KEY, hidden ? '1' : '0');
    document.body.classList.toggle('tm-margins-hidden', hidden);
    document.querySelector('#tm-margin-check-report')?.remove();

    const button = document.querySelector('.tm-visibility-button');
    if (button) {
      button.textContent = hidden ? 'Zobrazit marže' : 'Skrýt marže';
      button.title = hidden ? 'Zobrazit doplňky pro marže a slevy' : 'Skrýt vše přidané skriptem';
    }
  }

  function createCountryPicker() {
    if (document.querySelector('#tm-margin-panel')) return;

    const panel = document.createElement('div');
    panel.id = 'tm-margin-panel';

    const label = document.createElement('label');
    label.textContent = `${domainRule.label} – záložní DPH: `;

    const select = document.createElement('select');
    for (const code of domainRule.countries) {
      const country = COUNTRIES[code];
      const option = document.createElement('option');
      option.value = code;
      option.textContent = `${country.label} (${country.vat} %)`;
      option.selected = code === activeCountry;
      select.append(option);
    }

    select.addEventListener('change', () => {
      activeCountry = select.value;
      localStorage.setItem(STORAGE_KEY, activeCountry);
      const discountTargetInput = document.querySelector('.tm-target-discount-input');
      if (discountTargetInput) {
        discountTargetInput.step = String(currentPriceSettings().discountStep);
        discountTargetInput.max = currentPriceSettings().discountStep === 1 ? '99' : '99.9';
        if (currentPriceSettings().discountStep === 1) {
          targetDiscount = Math.round(parsePrice(discountTargetInput.value) ?? targetDiscount);
          discountTargetInput.value = String(targetDiscount);
        }
      }
      const taxInfo = document.querySelector('.tm-tax-info');
      if (taxInfo) taxInfo.textContent = `DPH cen: automaticky · ${currentPriceSettings().currency}: ${currentPriceSettings().actionPriceDecimals === 0 ? 'celé ceny' : '2 desetinná místa'}`;
      updateAllRows();
    });

    const checkButton = document.createElement('button');
    checkButton.type = 'button';
    checkButton.className = 'tm-margin-check-button';
    checkButton.textContent = 'Zkontrolovat marže';
    checkButton.addEventListener('click', runMarginCheck);

    const targetControl = document.createElement('div');
    targetControl.className = 'tm-target-margin-control';
    const targetLabel = document.createElement('label');
    targetLabel.textContent = 'Cílová marže ';
    const targetInput = document.createElement('input');
    targetInput.type = 'number';
    targetInput.className = 'tm-target-margin-input';
    targetInput.min = '0';
    targetInput.max = '99.9';
    targetInput.step = '0.1';
    targetInput.inputMode = 'decimal';
    targetInput.value = String(targetMargin);
    targetInput.addEventListener('input', () => targetInput.classList.remove('tm-discount-invalid'));
    targetLabel.append(targetInput, document.createTextNode(' %'));

    const selectedButton = document.createElement('button');
    selectedButton.type = 'button';
    selectedButton.className = 'tm-target-margin-button';
    selectedButton.textContent = 'Na vybrané';
    selectedButton.title = 'Nastavit běžnou cenu jen u produktů vybraných checkboxy Shoptetu';
    selectedButton.addEventListener('click', () => setRegularPricesForTargetMargin('selected'));

    const allButton = document.createElement('button');
    allButton.type = 'button';
    allButton.className = 'tm-target-margin-button tm-target-margin-all-button';
    allButton.textContent = 'Na všechny';
    allButton.title = 'Nastavit běžnou cenu u všech produktů na aktuální stránce';
    allButton.addEventListener('click', () => setRegularPricesForTargetMargin('all'));
    targetControl.append(targetLabel, selectedButton, allButton);

    const discountTargetControl = document.createElement('div');
    discountTargetControl.className = 'tm-target-discount-control';
    const discountTargetLabel = document.createElement('label');
    discountTargetLabel.textContent = 'Sleva ';
    const discountTargetInput = document.createElement('input');
    discountTargetInput.type = 'number';
    discountTargetInput.className = 'tm-target-discount-input';
    discountTargetInput.min = '0';
    discountTargetInput.max = currentPriceSettings().discountStep === 1 ? '99' : '99.9';
    discountTargetInput.step = String(currentPriceSettings().discountStep);
    discountTargetInput.inputMode = 'decimal';
    targetDiscount = normalizeRequestedDiscount(targetDiscount);
    discountTargetInput.value = String(targetDiscount);
    discountTargetInput.addEventListener('input', () => discountTargetInput.classList.remove('tm-discount-invalid'));
    discountTargetLabel.append(discountTargetInput, document.createTextNode(' %'));

    const discountSelectedButton = document.createElement('button');
    discountSelectedButton.type = 'button';
    discountSelectedButton.className = 'tm-target-discount-button';
    discountSelectedButton.textContent = 'Na vybrané';
    discountSelectedButton.title = 'Nastavit slevu jen u produktů vybraných checkboxy Shoptetu';
    discountSelectedButton.addEventListener('click', () => setDiscountsForRows('selected'));

    const discountAllButton = document.createElement('button');
    discountAllButton.type = 'button';
    discountAllButton.className = 'tm-target-discount-button tm-target-discount-all-button';
    discountAllButton.textContent = 'Na všechny';
    discountAllButton.title = 'Nastavit slevu u všech produktů na aktuální stránce';
    discountAllButton.addEventListener('click', () => setDiscountsForRows('all'));
    discountTargetControl.append(discountTargetLabel, discountSelectedButton, discountAllButton);

    const taxInfo = document.createElement('span');
    taxInfo.className = 'tm-tax-info';
    taxInfo.textContent = `DPH cen: automaticky · ${currentPriceSettings().currency}: ${currentPriceSettings().actionPriceDecimals === 0 ? 'celé ceny' : '2 desetinná místa'}`;
    taxInfo.title = 'Skript samostatně čte režim a sazbu DPH. U CZK nastavuje akční ceny přednostně na celé koruny.';

    const visibilityButton = document.createElement('button');
    visibilityButton.type = 'button';
    visibilityButton.className = 'tm-visibility-button';
    visibilityButton.addEventListener('click', () => applyVisibility(!marginsHidden));

    label.append(select);
    panel.append(label, taxInfo, targetControl, discountTargetControl, checkButton, visibilityButton);
    document.body.append(panel);
    applyVisibility(marginsHidden);
  }

  function updateProductDetail() {
    const panel = document.querySelector('#cenik');
    const actionInput = panel?.querySelector('input[name="actionPrice"]');
    const priceForm = actionInput?.closest('.v2form');
    const regularInput = priceForm?.querySelector('input[name^="pricelistPrice["]');
    if (!regularInput) return;

    let summary = priceForm.querySelector('.tm-detail-discount-summary');
    if (!summary) {
      summary = document.createElement('div');
      summary.className = 'tm-detail-discount-summary';
      summary.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px 20px;width:fit-content;max-width:100%;margin:12px 0;padding:10px 14px;border:1px solid #dce5ed;border-radius:8px;background:#f5f9fc;color:#24374a;font-weight:600';
      priceForm.append(summary);
    }

    const readPrice = (input) => parsePrice(input?.value.trim());
    const regular = readPrice(regularInput);
    const action = readPrice(actionInput);
    const purchase = readPrice(priceForm.querySelector('input[name="purchasePrice"]'));
    const enabled = priceForm.querySelector('input[name="actionPriceHandler"]')?.checked;
    let values;

    if (!enabled) {
      values = ['Akční cena je vypnutá'];
    } else if (!(regular > 0) || !(action > 0)) {
      values = ['Pro výpočet vyplňte běžnou a akční cenu'];
    } else {
      const { vat, locale } = COUNTRIES[activeCountry];
      const saleVat = regularInput.name.replace(/^pricelistPrice/, 'pricelistVatRate');
      const taxSettings = {
        sale: parseTaxCell(priceForm.querySelector(`select[name="${saleVat}"]`)?.selectedOptions[0], vat),
        purchase: parseTaxCell(priceForm.querySelector('select[name="purchasePriceVatRate"]')?.selectedOptions[0], vat),
      };
      const currencyCode = priceForm.querySelector('select[name="currencyId"]')?.selectedOptions[0]?.textContent.trim();
      const currency = /^[A-Z]{3}$/.test(currencyCode ?? '') ? currencyCode : COUNTRIES[activeCountry].currency;
      const money = new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 2 });
      const percent = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
      const saving = regular - action;
      const discount = displayedDiscountPercent(saving / regular * 100);
      const calculation = purchase != null && purchase >= 0 ? calculateMargin(action, purchase, taxSettings) : null;
      values = [
        saving >= 0 ? `Sleva ${discount} % · ${money.format(saving)}` : 'Akční cena je vyšší než běžná cena',
        calculation
          ? `Marže po slevě ${percent.format(calculation.margin)} % · zisk ${money.format(calculation.profitNet)} bez DPH`
          : 'Marže po slevě není k dispozici bez nákupní ceny',
      ];
    }

    const next = values.join(' | ');
    if (summary.dataset.values === next) return;
    summary.dataset.values = next;
    summary.replaceChildren(...values.map((value) => {
      const item = document.createElement('span');
      item.textContent = value;
      return item;
    }));
  }

  if (/^\/admin\/produkty-detail\/?$/.test(location.pathname)) {
    const updateIfPricing = (event) => {
      if (event.target.closest('#cenik')) updateProductDetail();
    };
    document.addEventListener('input', updateIfPricing);
    document.addEventListener('change', updateIfPricing);
    let pending = false;
    new MutationObserver(() => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => {
        pending = false;
        updateProductDetail();
      });
    }).observe(document.body, { childList: true, subtree: true });
    updateProductDetail();
    return;
  }

  const style = document.createElement('style');
  style.textContent = `
    #tm-margin-panel {
      position: fixed;
      right: 18px;
      bottom: 18px;
      z-index: 2147483647;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      max-width: calc(100vw - 36px);
      padding: 10px 12px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      background: #fff;
      box-shadow: 0 4px 18px rgba(0, 0, 0, .18);
      color: #1f2937;
      font: 600 13px/1.3 sans-serif;
    }
    #tm-margin-panel select {
      margin-left: 5px;
      padding: 4px 6px;
      border: 1px solid #94a3b8;
      border-radius: 5px;
      background: #fff;
    }
    .tm-margin-check-button,
    .tm-visibility-button,
    .tm-target-margin-button,
    .tm-target-discount-button {
      padding: 5px 9px;
      border: 0;
      border-radius: 5px;
      color: #fff;
      font: 700 12px/1.3 sans-serif;
      cursor: pointer;
    }
    .tm-margin-check-button { background: #2563eb; }
    .tm-margin-check-button:hover { background: #1d4ed8; }
    .tm-target-margin-control,
    .tm-target-discount-control { display: flex; align-items: center; gap: 5px; }
    .tm-target-margin-control label,
    .tm-target-discount-control label { white-space: nowrap; }
    .tm-target-margin-input,
    .tm-target-discount-input {
      box-sizing: border-box;
      width: 58px;
      height: 26px;
      padding: 2px 5px;
      border: 1px solid #94a3b8;
      border-radius: 5px;
      font: 700 12px/1 sans-serif;
    }
    .tm-target-margin-button { background: #08783e; }
    .tm-target-margin-button:hover { background: #066633; }
    .tm-target-margin-all-button { background: #0f766e; }
    .tm-target-margin-all-button:hover { background: #115e59; }
    .tm-target-discount-button { background: #c2410c; }
    .tm-target-discount-button:hover { background: #9a3412; }
    .tm-target-discount-all-button { background: #b45309; }
    .tm-target-discount-all-button:hover { background: #92400e; }
    .tm-tax-info { color: #475569; font-size: 11px; white-space: nowrap; cursor: help; }
    .tm-visibility-button { background: #475569; }
    .tm-visibility-button:hover { background: #334155; }
    .tm-margin-result {
      margin-top: 5px;
      white-space: nowrap;
      font: 700 11px/1.25 sans-serif;
      cursor: help;
    }
    .tm-margin-good { color: #08783e; }
    .tm-margin-bad { color: #c62828; }
    .tm-margin-neutral { color: #64748b; }
    .tm-margin-action { color: #dc2626 !important; }
    .tm-action-period-status {
      margin-top: 5px;
      white-space: nowrap;
      font: 800 11px/1.25 sans-serif;
      cursor: help;
    }
    .tm-action-period-neutral { color: #64748b; }
    .tm-action-period-warning { color: #b45309; }
    .tm-action-period-running { color: #2563eb; }
    .tm-action-period-ok { color: #08783e; }
    .tm-action-period-no { color: #c62828; }
    body:not(.tm-margins-hidden) input[name^="actionPrice."] {
      color: #dc2626 !important;
      font-weight: 700 !important;
    }
    .tm-discount-control {
      display: contents;
      align-items: center;
      gap: 3px;
      margin-top: 5px;
      color: #475569;
      white-space: nowrap;
      font: 600 11px/1.2 sans-serif;
    }
    .tm-discount-input {
      box-sizing: border-box;
      width: 52px;
      height: 24px;
      padding: 2px 4px;
      border: 1px solid #94a3b8;
      border-radius: 4px;
      background: #fff;
      color: #dc2626;
      font: 700 12px/1 sans-serif;
    }
    .tm-discount-invalid { border-color: #dc2626; background: #fef2f2; }
    tr.tm-margin-check-anomaly { outline: 2px solid #f59e0b; outline-offset: -2px; }
    tr.tm-margin-check-flash { animation: tm-margin-flash 1.5s ease-out; }
    @keyframes tm-margin-flash {
      0%, 40% { background: #fef3c7; }
      100% { background: transparent; }
    }
    #tm-margin-check-report {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: rgba(15, 23, 42, .48);
      font-family: sans-serif;
    }
    .tm-check-dialog {
      width: min(680px, 100%);
      max-height: min(720px, calc(100vh - 32px));
      overflow: hidden;
      border-radius: 10px;
      background: #fff;
      box-shadow: 0 18px 60px rgba(0, 0, 0, .3);
      color: #1f2937;
    }
    .tm-check-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 14px 16px;
      border-bottom: 1px solid #e2e8f0;
      font-size: 16px;
    }
    .tm-check-header button {
      border: 0;
      background: transparent;
      color: #64748b;
      font-size: 25px;
      line-height: 1;
      cursor: pointer;
    }
    .tm-check-summary { margin: 0; padding: 11px 16px; background: #f8fafc; font-size: 12px; }
    .tm-check-list { max-height: min(560px, calc(100vh - 150px)); overflow: auto; padding: 10px; }
    .tm-check-item {
      display: flex;
      width: 100%;
      flex-direction: column;
      gap: 3px;
      margin: 0 0 7px;
      padding: 9px 10px;
      border: 1px solid #fed7aa;
      border-radius: 6px;
      background: #fff7ed;
      color: #7c2d12;
      text-align: left;
      cursor: pointer;
    }
    .tm-check-item:hover { border-color: #f59e0b; background: #ffedd5; }
    .tm-check-item span { font-size: 12px; }
    .tm-check-ok { padding: 18px; color: #08783e; text-align: center; }
    .tm-check-category { margin-bottom: 12px; padding: 8px; border-radius: 8px; }
    .tm-check-category:last-child { margin-bottom: 0; }
    .tm-check-category h3 { margin: 0 0 8px; font-size: 14px; }
    .tm-check-category-empty { padding: 9px; color: #64748b; font-size: 12px; }
    .tm-check-category-regular { border: 1px solid #bfdbfe; background: #eff6ff; }
    .tm-check-category-regular h3 { color: #1d4ed8; }
    .tm-check-category-regular .tm-check-item { border-color: #93c5fd; background: #fff; color: #1e3a8a; }
    .tm-check-category-regular .tm-check-item:hover { background: #dbeafe; }
    .tm-check-category-action { border: 1px solid #fecaca; background: #fef2f2; }
    .tm-check-category-action h3 { color: #b91c1c; }
    .tm-check-category-action .tm-check-item { border-color: #fca5a5; background: #fff; color: #7f1d1d; }
    .tm-check-category-action .tm-check-item:hover { background: #fee2e2; }
    body.tm-margins-hidden .tm-margin-result,
    body.tm-margins-hidden .tm-discount-control,
    body.tm-margins-hidden .tm-action-period-status { display: none !important; }
    body.tm-margins-hidden tr.tm-margin-check-anomaly { outline: none; }
    body.tm-margins-hidden #tm-margin-panel > :not(.tm-visibility-button) { display: none !important; }
    body.tm-margins-hidden #tm-margin-panel { padding: 6px; }
    @media (max-width: 700px) {
      #tm-margin-panel { right: 8px; bottom: 8px; max-width: calc(100vw - 16px); flex-wrap: wrap; }
    }
  `;
  document.head.append(style);

  createCountryPicker();
  updateAllRows();

  // Přepočet při ruční změně ceny.
  document.addEventListener('input', (event) => {
    if (event.target.matches('input[name^="price."], input[name^="actionPrice."], input[name^="purchasePrice."]')) {
      updateRow(event.target.closest('tr'));
    }
  }, true);

  function scheduleActionDateUpdate(event) {
    const row = event.target.closest('tr');
    if (!row) return;
    const isActionUntil = event.target.matches('input[name^="actionUntil."]')
      || event.target.closest('[aria-label="Akce do"]');
    if (!isActionUntil) return;
    requestAnimationFrame(() => updateRow(row));
  }

  document.addEventListener('input', scheduleActionDateUpdate);
  document.addEventListener('change', scheduleActionDateUpdate);

  // Tabulku vykresluje React a může ji kdykoli nahradit (stránkování, filtr apod.).
  let scheduled = false;
  const observer = new MutationObserver(() => {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      createCountryPicker();
      updateAllRows();
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();
