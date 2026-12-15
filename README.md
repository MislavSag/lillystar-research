# Lillystar — momentum u niskom režimu

[Otvori interaktivni izvještaj](https://mislavsag.github.io/lillystar-research/)

Pregled istraživanja od 24. studenoga do 15. prosinca 2026. Glavna usporedba obuhvaća 2.179 burzovnih dana od 2. siječnja 2018. do 2. rujna 2026., uključujući 365 dana u niskom režimu.

## Kako čitati tablice

| Datoteka | Sadržaj |
| --- | --- |
| [results.csv](results.csv) | Pet ispravljenih simulacija u QuantConnectu uz tjednu provjeru režima |
| [annual.csv](annual.csv) | Složeni prinosi po godinama, uključujući SPY i bezrizičnu imovinu |
| [active.csv](active.csv) | Prinosi samo na dane momentuma, bez dodatnih dana izlaska |
| [local.csv](local.csv) | Lokalna usporedba osnovnih i povišenih troškova |
| [hard.csv](hard.csv) | Mjesečni pragovi od P25 do P35, lokalno |
| [grid.csv](grid.csv) | Usporedba signala, izbora klastera i dugih i kratkih pozicija |
| [mid.csv](mid.csv) | Srednji režim s različitim ETF-ovima i troškovima |
| [pairs.csv](pairs.csv) | Raniji QC test, FF5 3 + 3 i cijeli par klastera |
| [gates.csv](gates.csv) | Raniji QC test, tjedni i mjesečni režimi |

Oznaka `opt` predstavlja dnevnu optimizaciju, `weekly` pravilo 90 % i 20/5, `monthly` mjesečni rebalans, `daily` obvezni dnevni rebalans, a `hybrid` kombinaciju optimizacije i referentnih pravila. Svih pet varijanti u glavnoj usporedbi provjerava režim jednom tjedno.

Ukupni Sharpe računamo iz dnevnih prinosa nakon modeliranih troškova i dnevne bezrizične stope. Prinosi su u decimalnom zapisu. U 2026. prikazan je dio godine do 2. rujna. Ranije QC usporedbe prethode ispravku identifikatora vrijednosnica i prikazane su odvojeno.

Stranica sadrži povijesne simulacije i sažetke istraživanja. Ista je povijest korištena u razvoju strategije. Rezultati ne jamče buduće prinose.
