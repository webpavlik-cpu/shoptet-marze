# Shoptet marže 1.5.0

První veřejně připravené vydání userscriptu pro stránku Ceny v administraci Shoptetu.

## Hlavní funkce

- výpočet marže, čistého zisku a přirážky,
- výpočet slevy a akční ceny,
- hromadné nastavení běžné ceny podle cílové marže,
- hromadné nastavení slevy pro vybrané nebo všechny produkty stránky,
- použití standardních výběrových checkboxů Shoptetu,
- automatická detekce cen s DPH a bez DPH,
- nezávislé zpracování prodejní a nákupní DPH,
- kontrola chybějících, krajních a statisticky neobvyklých marží,
- lokální zapamatování uživatelských nastavení.

## Bezpečnost

Skript nepoužívá externí knihovny, neprovádí vlastní síťové požadavky a neodesílá ceny ani jiné údaje mimo otevřenou stránku. Změny cen pouze vyplní do formuláře; uživatel je musí uložit standardním tlačítkem Shoptetu.

## Upozornění

Jde o neoficiální doplněk, který není součástí společnosti Shoptet. Před hromadným uložením ověřte několik vypočtených cen a správnou detekci DPH v tooltipu marže.

Podrobná instalace, vzorce, konfigurace sazeb DPH a nastavení kontroly marží jsou uvedené v `README.md`.
