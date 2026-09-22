# Shoptet marže 1.6.4

Souhrnné opravné vydání navazující na poslední zveřejněnou verzi **1.6.0**.

Verze **1.6.1 až 1.6.3 byly pouze průběžné vývojové meziverze během ladění zaokrouhlování slevy a nebyly samostatně zveřejněny**. Všechny výsledné opravy jsou zahrnuté přímo ve verzi 1.6.4, takže není potřeba instalovat žádnou z přeskočených verzí.

## Co se změnilo od verze 1.6.0

### Sjednocení zobrazení slevy se Shoptetem

- vypočtená sleva se zobrazuje jako matematicky zaokrouhlené celé procento,
- přesná sleva `14,996 %` se proto zobrazí jako `15 %`, stejně jako zákazníkům v Shoptetu,
- informační řádek pod akční cenou a pole `🔥 %` nyní ukazují stejné celé procento,
- odstraněno nesprávné zaokrouhlování směrem dolů, které zobrazovalo `14 %`.

### Zachování hodnoty v poli `🔥 %`

- ručně zadaných `15 %` se po uložení nebo překreslení tabulky již nezmění na `14 %`,
- po načtení se hodnota pole znovu dopočítá běžným matematickým zaokrouhlením,
- hromadné nastavení slevy používá stejnou logiku jako jednotlivé řádky.

### Přesnější vysvětlení výpočtu

- tooltip nově rozlišuje zaokrouhlenou a přesně vypočtenou slevu,
- přesná hodnota zůstává dostupná na dvě desetinná místa,
- lze tak snadno ověřit rozdíl způsobený zaokrouhlením ceny na haléře.

### Standardní zaokrouhlení akční ceny

- akční cena se nadále standardně zaokrouhluje na dvě desetinná místa,
- 15 % z běžné ceny 136,90 vytvoří matematickou cenu 116,365 a do Shoptetu se zapíše 116,37,
- výsledná přesná sleva je přibližně 14,996 %, ale zákaznická část Shoptetu ji správně zobrazí jako 15 %.

## Přeskočené vývojové verze

- **1.6.1** – první úprava zobrazení celého procenta a doplnění přesné hodnoty do tooltipu,
- **1.6.2** – oddělení editovatelného pole `🔥 %` od informačního zobrazení, aby se zadaná hodnota po uložení neměnila,
- **1.6.3** – ověřování vlivu zaokrouhlení akční ceny na výsledné procento,
- **1.6.4** – finální řešení ověřené podle zobrazení na zákaznické části Shoptetu.

## Aktualizace

Stačí nahradit nebo aktualizovat přímo na verzi **1.6.4**. Tampermonkey nevyžaduje postupnou instalaci verzí 1.6.1, 1.6.2 a 1.6.3.
