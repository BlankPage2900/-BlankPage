> Historical snapshot of `docs/ui-audit/phase-32/data-check.txt` · Record date Unknown

# phase-32-data-check

````text
parameter rows, unique keys, unmatched material keys 36 36 0
undefined ('GaP', 'Gamma') 0.0
undefined ('GaP', 'Gamma') 100.0
undefined ('GaP', 'Gamma') 200.0
undefined ('GaP', 'Gamma') 300.0
undefined ('GaP', 'Gamma') 500.0
undefined ('GaP', 'Gamma') 700.0
undefined ('GaP', 'Gamma') 900.0
undefined ('GaP', 'Gamma') 1100.0
Varshni rows 279 within 1e-6 eV 279 max difference 4.440892098500626e-16
target range -0.06988188976377957 9.3
temperature split holdout 300 K 251 36
unique feature keys 287
formula holdout folds
AlAs 263 24
AlN 263 24
AlP 263 24
AlSb 263 24
GaAs 263 24
GaN 263 24
GaP 263 24
GaSb 263 24
InAs 263 24
InN 263 24
InP 264 23
InSb 263 24
columns missing from materials.csv {'expt_gap'}
('GaAs', 300, 'Gamma') 1.4224821428571428 finite True
('GaP', 300, 'Gamma') nan finite False
('InP', 0, 'X') nan finite False
('InSb', 1100, 'Gamma') -0.06988188976377957 finite True
mean reference 300K MAE 1.2787965511046635
mean reference grouped macro MAE 1.4131672947769243
mean reference grouped pooled MAE 1.4152910486424923
linear interpolation holdout 300K MAE 0.0058965869360090165 max 0.011634795863978198 n 36
````
