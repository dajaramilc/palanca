# Contraste de citas de los apuntes (rag/*.md)

Revisado el 2026-12-22 contra PubMed (resúmenes y, cuando había acceso abierto, texto completo) y las guías originales. Las correcciones ya están aplicadas en `rag/*.md` (22-dic-2026).

**Resultado:** 33 afirmaciones con cita → **25 Correcta · 7 Matizar · 1 Incorrecta · 0 No encontrada**.

`habilidades.md` no tiene citas: declara que es práctica de entrenadores.

## Las 5 correcciones más importantes

1. **Dolor «no pase de 3» atribuido a Silbernagel 2007** (lesiones): el estudio permitía hasta 5 de 10.
2. **«Rendimientos decrecientes» y «10 series» (Schoenfeld 2017)** (programación, empuje, tirón): ese estudio no muestra rendimientos decrecientes y el corte de 10+ series fue solo una tendencia.
3. **Frecuencia «al menos 2 sesiones por músculo» (Schoenfeld 2016)** (programación): los mismos autores lo actualizaron en 2019; a igual volumen, la frecuencia apenas cambia el crecimiento.
4. **NICE 2016 y el reposo en cama** (lesiones): la guía pide seguir con las actividades normales; no menciona el reposo en cama.
5. **Cafeína: cortar «8 horas antes»** (recuperación, sin cita): con las dosis que recomienda nutrición (3 a 6 mg/kg) hacen falta bastantes más.

## Tabla de citas

| Archivo y sección | Afirmación | Fuente real | Veredicto | Texto corregido propuesto |
|---|---|---|---|---|
| lesiones · Molestia leve | Dolor que no pase de 3/10 y no empeore en 24 h; el criterio viene de la rehabilitación de tendones (Silbernagel 2007) | Silbernagel KG et al., 2007, Am J Sports Med. [PMID 17307888](https://pubmed.ncbi.nlm.nih.gov/17307888/). 38 pacientes con tendinopatía de Aquiles. El texto completo permite dolor **hasta 5/10** durante y después, que baje a la mañana siguiente y no aumente semana a semana | **Incorrecta** | Reduce series, rango o dificultad hasta que el dolor sea leve, no más de 3 en una escala de 0 a 10, y comprueba que a la mañana siguiente haya vuelto a lo habitual y no aumente semana a semana. El 3 es un tope prudente; en la rehabilitación del tendón de Aquiles se ha permitido hasta 5 (Silbernagel 2007). |
| lesiones · Lumbar | El dolor lumbar inespecífico suele mejorar; las guías recomiendan mantenerse activo en lugar de guardar reposo en cama (NICE 2016) | NICE NG59, 2016 (actualizada después), [recomendación 1.2.1](https://www.nice.org.uk/guidance/ng59/chapter/Recommendations): informar y animar a continuar con las actividades normales. No menciona el reposo en cama | **Matizar** | El dolor lumbar inespecífico es muy común y suele mejorar; la guía británica recomienda seguir con tus actividades normales en la medida de lo posible (NICE 2016). |
| lesiones · Rodilla | Fortalecer cuádriceps y cadera tiene buen respaldo para el dolor anterior de rodilla (Collins 2018) | Collins NJ et al., 2018, Br J Sports Med (consenso). [PMID 29925502](https://pubmed.ncbi.nlm.nih.gov/29925502/). Recomienda ejercicio, sobre todo combinando cadera y rodilla | Correcta | |
| movilidad · Calentamiento | Un calentamiento que sube la temperatura y ensaya los movimientos suele mejorar el rendimiento (Fradkin 2010) | Fradkin AJ et al., 2010, J Strength Cond Res. [PMID 19996770](https://pubmed.ncbi.nlm.nih.gov/19996770/). Mejoró en el 79 % de las medidas | Correcta | |
| movilidad · Estiramientos | Estáticos ≥60 s pueden reducir un poco la fuerza; los cortos, efecto mínimo, sobre todo en un calentamiento completo (Behm 2016) | Behm DG et al., 2016, Appl Physiol Nutr Metab. [PMID 26642915](https://pubmed.ncbi.nlm.nih.gov/26642915/). −4,6 % con ≥60 s y −1,1 % con menos | Correcta | |
| movilidad · Estiramientos | Estirar no elimina las agujetas de forma relevante (Cochrane 2011) | Herbert RD, de Noronha M, Kamper SJ, 2011, Cochrane Database Syst Rev. [PMID 21735398](https://pubmed.ncbi.nlm.nih.gov/21735398/) | Correcta | |
| movilidad · Cadera y tobillo | La fuerza en rango completo también mejora la movilidad (Afonso 2021) | Afonso J et al., 2021, Healthcare. [PMID 33917036](https://pubmed.ncbi.nlm.nih.gov/33917036/). Fuerza y estiramiento no difirieron en rango de movimiento; estudios muy heterogéneos | Correcta | |
| nutricion · Proteína | 1,4 a 2,0 g/kg al día para ganar o conservar músculo (ISSN 2017) | Jäger R et al., 2017, J Int Soc Sports Nutr. [PMID 28642676](https://pubmed.ncbi.nlm.nih.gov/28642676/). Respalda también las tomas de 20 a 40 g cada 3 a 4 h | Correcta | |
| nutricion · Proteína | El beneficio medio se estabiliza cerca de 1,6 g/kg; algunas personas pueden aprovechar hasta 2,2 (Morton 2018) | Morton RW et al., 2018, Br J Sports Med. [PMID 28698222](https://pubmed.ncbi.nlm.nih.gov/28698222/). Punto de corte 1,62 (IC 95 %: 1,03 a 2,20), adultos sanos; el corte no alcanzó significación (p = 0,079) | Correcta | |
| nutricion · Ganar músculo | Mantén proteína cercana a 1,6 g/kg (Morton 2018) | La misma. [PMID 28698222](https://pubmed.ncbi.nlm.nih.gov/28698222/) | Correcta | |
| nutricion · Perder grasa | Ritmo prudente de 0,5 a 1 % del peso por semana (Helms 2014) | Helms ER, Aragon AA, Fitschen PJ, 2014, J Int Soc Sports Nutr. [PMID 24864135](https://pubmed.ncbi.nlm.nih.gov/24864135/). Pensado para culturistas naturales que preparan competencia | Correcta | |
| nutricion · Carbohidratos | Al menos 400 g diarios de frutas y verduras (OMS) | OMS, [Healthy diet](https://www.who.int/news-room/fact-sheets/detail/healthy-diet): al menos 400 g al día desde los 10 años | Correcta | |
| nutricion · Creatina | De los suplementos con más respaldo para fuerza y masa; 3 a 5 g diarios (ISSN 2017) | Kreider RB et al., 2017, J Int Soc Sports Nutr. [PMID 28615996](https://pubmed.ncbi.nlm.nih.gov/28615996/) | Correcta | |
| nutricion · Creatina | A cualquier hora; sin carga obligatoria; puede subir 1 o 2 kg, sobre todo por agua (bajo la misma cita) | La misma. Sin carga, las reservas se llenan en 3 a 4 semanas. La retención descrita es de unos 0,5 a 1 L y con fase de carga; no encontré «1 a 2 kg» ni nada sobre la hora | **Matizar** | No exige fase de carga (sin ella tarda 3 o 4 semanas en llenar las reservas) y puede subir un poco el peso, alrededor de 1 kilo, sobre todo por agua. |
| nutricion · Cafeína | 3 a 6 mg/kg unos 60 minutos antes (ISSN 2021) | Guest NS et al., 2021, J Int Soc Sports Nutr. [PMID 33388079](https://pubmed.ncbi.nlm.nih.gov/33388079/). La dosis mínima útil puede ser 2 mg/kg | Correcta | |
| nutricion · Hidratación | Perder más del 2 % del peso sudando puede reducir el rendimiento (ACSM 2007) | Sawka MN et al., 2007, Med Sci Sports Exerc. [PMID 17277604](https://pubmed.ncbi.nlm.nih.gov/17277604/) | Correcta | |
| piernas · Isquiotibiales | Los programas con ejercicio nórdico reducen las lesiones de isquiotibiales en deportistas (van Dyk 2019) | van Dyk N et al., 2019, Br J Sports Med. [PMID 30808663](https://pubmed.ncbi.nlm.nih.gov/30808663/): riesgo a la mitad. Ojo: un reanálisis (Impellizzeri 2021, [PMID 34520846](https://pubmed.ncbi.nlm.nih.gov/34520846/)) considera la evidencia no concluyente | Correcta | |
| programacion · Series | Unas 10 series por músculo a la semana; más volumen da algo más, **con rendimientos decrecientes** (Schoenfeld 2017) | Schoenfeld BJ, Ogborn D, Krieger JW, 2017, J Sports Sci. [PMID 27433992](https://pubmed.ncbi.nlm.nih.gov/27433992/). Relación dosis-respuesta, +0,37 % por serie; las categorías <5, 5-9 y 10+ fueron tendencia (p = 0,074). Los rendimientos decrecientes son de Pelland 2026 ([PMID 41343037](https://pubmed.ncbi.nlm.nih.gov/41343037/)) | **Matizar** | Para ganar músculo, apunta a unas 10 series exigentes o más por grupo muscular a la semana; más volumen suele dar más crecimiento (Schoenfeld 2017), aunque cada serie extra aporta cada vez menos (Pelland 2026). |
| programacion · Frecuencia | Reparte en al menos 2 sesiones por semana por músculo (Schoenfeld 2016) | Schoenfeld BJ et al., 2016, Sports Med. [PMID 27102172](https://pubmed.ncbi.nlm.nih.gov/27102172/) sí lo concluyó, pero su actualización de 2019, J Sports Sci ([PMID 30558493](https://pubmed.ncbi.nlm.nih.gov/30558493/)), halló que a igual volumen la frecuencia no cambia de forma relevante el crecimiento | **Matizar** | Repartir el volumen en 2 o más sesiones por músculo es cómodo y ayuda a la fuerza; para ganar músculo importa sobre todo el total semanal (Schoenfeld 2019). |
| programacion · Series | La OMS 2020 pide fuerza al menos 2 días semanales | Bull FC et al., 2020, Br J Sports Med. [PMID 33239350](https://pubmed.ncbi.nlm.nih.gov/33239350/) | Correcta | |
| programacion · RIR | Entrenar cerca del fallo importa, pero llegar siempre no es necesario (Refalo 2023) | Refalo MC et al., 2023, Sports Med. [PMID 36334240](https://pubmed.ncbi.nlm.nih.gov/36334240/). Respalda que el fallo no es necesario; no demuestra por sí solo que la cercanía importe ni fija el rango 1 a 3. Eso lo apoya Robinson 2024 ([PMID 38970765](https://pubmed.ncbi.nlm.nih.gov/38970765/)) | **Matizar** | Para hipertrofia, trabaja la mayoría de series con RIR 1 a 3; acercarse al fallo ayuda (Robinson 2024), pero llegar a él no es necesario (Refalo 2023). |
| programacion · Descansos | Pausas de 3 min dieron más fuerza y músculo que las de 1 min en hombres entrenados (Schoenfeld 2016) | Schoenfeld BJ et al., 2016, J Strength Cond Res. [PMID 26605807](https://pubmed.ncbi.nlm.nih.gov/26605807/). 21 hombres, 8 semanas; en músculo la diferencia clara fue en el muslo | Correcta | |
| programacion · Descarga | Consenso de expertos (Bell 2023): útil, con poca evidencia experimental sobre la frecuencia ideal | Bell L et al., 2023, Sports Med Open. [PMID 37730925](https://pubmed.ncbi.nlm.nih.gov/37730925/). Consenso de entrenadores | Correcta | |
| programacion · Calistenia y pesas | El músculo crece con cargas variadas si las series son exigentes (Schoenfeld 2017) | Schoenfeld BJ, Grgic J, Ogborn D, Krieger JW, 2017, J Strength Cond Res (otro estudio de 2017). [PMID 28834797](https://pubmed.ncbi.nlm.nih.gov/28834797/). Series al fallo; la fuerza máxima sí favorece cargas altas | Correcta | |
| empuje · Cuándo avanzar | Unas 10 o más series semanales para pecho (Schoenfeld 2017) | [PMID 27433992](https://pubmed.ncbi.nlm.nih.gov/27433992/). No da una cifra propia para pecho y el corte de 10+ fue tendencia. ACSM 2026 ([PMID 41843416](https://pubmed.ncbi.nlm.nih.gov/41843416/)) respalda ≥10 series para hipertrofia | **Matizar** | Entrena empuje 2 o 3 veces por semana, con unas 10 o más series semanales para pecho (ACSM 2026), y equilibra con un volumen similar o mayor de tirón. |
| tiron · Lastradas | Descansa 3 minutos: las pausas largas favorecen la fuerza (Schoenfeld 2016) | [PMID 26605807](https://pubmed.ncbi.nlm.nih.gov/26605807/) | Correcta | |
| tiron · Equilibrar | 10 a 20 series semanales de espalda en 2 o 3 sesiones (Schoenfeld 2017 respalda 10 o más por músculo) | [PMID 27433992](https://pubmed.ncbi.nlm.nih.gov/27433992/): tendencia, sin tope superior ni dato de espalda. El rango alto se parece al de Baz-Valle 2022 ([PMID 35291645](https://pubmed.ncbi.nlm.nih.gov/35291645/)): 12 a 20 series, hombres jóvenes entrenados | **Matizar** | Un reparto razonable es de 10 a 20 series semanales de espalda, divididas en 2 o 3 sesiones; en general, más volumen da más músculo (Schoenfeld 2017). |
| recuperacion · Sueño | Al menos 7 horas habituales (consenso AASM y Sleep Research Society, 2015) | Watson NF et al., 2015, Sleep. [PMID 26039963](https://pubmed.ncbi.nlm.nih.gov/26039963/), [texto AASM](https://www.aasm.org/resources/pdf/adultsleepdurationconsensus.pdf). Adultos de 18 a 60 años | Correcta | |
| recuperacion · Sueño | Dormir poco en déficit favorece perder más masa magra (Nedeltcheva 2010) | Nedeltcheva AV et al., 2010, Ann Intern Med. [PMID 20921542](https://pubmed.ncbi.nlm.nih.gov/20921542/). Solo 10 adultos con sobrepeso, 5,5 frente a 8,5 h | Correcta | |
| recuperacion · Agujetas | Aparecen a las 12-24 h, máximo entre 24 y 72, desaparecen en pocos días (Cheung 2003) | Cheung K, Hume P, Maxwell L, 2003, Sports Med. [PMID 12617692](https://pubmed.ncbi.nlm.nih.gov/12617692/). El resumen no trae los tiempos y no abrí el texto completo; los confirmé en una revisión abierta que lo cita entre tres fuentes ([PMC13860910](https://pmc.ncbi.nlm.nih.gov/articles/PMC13860910/): 12-24 h, pico 24-72, 5-7 días) | Correcta | |
| recuperacion · Estrés | Estrés alto asociado a recuperación de fuerza más lenta (Stults-Kolehmainen 2014) | Stults-Kolehmainen MA et al., 2014, J Strength Cond Res. [PMID 24343323](https://pubmed.ncbi.nlm.nih.gov/24343323/). 31 universitarios | Correcta | |
| recuperacion · Descanso | OMS 2020: 150 a 300 minutos semanales de actividad aeróbica moderada | Bull FC et al., 2020. [PMID 33239350](https://pubmed.ncbi.nlm.nih.gov/33239350/) (o 75 a 150 vigorosos) | Correcta | |
| recuperacion · Descanso | Baños fríos tras la fuerza, usados habitualmente, pueden reducir las ganancias (Roberts 2015) | Roberts LA et al., 2015, J Physiol. [PMID 26174323](https://pubmed.ncbi.nlm.nih.gov/26174323/). Hombres, 12 semanas, 10 min de inmersión | Correcta | |

## Cifras sin cita que conviene corregir

| Archivo | Dice | Lo que hay | Texto propuesto |
|---|---|---|---|
| recuperacion · Sueño | Corta la cafeína unas 8 horas antes de acostarte | Gardiner 2023 ([PMID 36870101](https://pubmed.ncbi.nlm.nih.gov/36870101/)): 8,8 h para un café (107 mg); 13,2 h para un preentreno (217 mg) | Corta la cafeína al menos 9 horas antes de acostarte, y más si tomaste una dosis alta como un preentreno (Gardiner 2023). |
| programacion · RIR | Los principiantes suelen calcular mal el RIR | Halperin 2022 ([PMID 34542869](https://pubmed.ncbi.nlm.nih.gov/34542869/)): todos se equivocan (en promedio subestiman cerca de 1 repetición) y la experiencia no lo cambió | Casi todos calculan el RIR con algo de error, entrenados o no: una vez cada varias semanas, prueba una serie segura al fallo para calibrarte. |
| movilidad · Estiramientos | 2 a 4 series de 30 a 60 s, al menos 2 o 3 días | ACSM 2011 ([PMID 21694556](https://pubmed.ncbi.nlm.nih.gov/21694556/)) pide un total de 60 s por ejercicio, ≥2 días; 2-4 × 30-60 s está en el mínimo o por encima | Para ganar flexibilidad, acumula al menos 60 segundos por ejercicio (por ejemplo, 2 a 4 series de 30 segundos), 2 o más días por semana (ACSM 2011). |

## Cifras sin cita que sí tienen respaldo (se pueden citar)

| Archivo | Cifra | Fuente |
|---|---|---|
| nutricion | 3 a 5 comidas de 20 a 40 g de proteína | Jäger 2017, ISSN ([PMID 28642676](https://pubmed.ncbi.nlm.nih.gov/28642676/)) |
| nutricion | Subir 0,25 a 0,5 % del peso por semana | Iraki 2019 ([PMID 31247944](https://pubmed.ncbi.nlm.nih.gov/31247944/)), culturistas principiantes e intermedios |
| nutricion | Proteína 1,6 a 2,2 g/kg en déficit | Apoyo parcial: ISSN 2017 sugiere incluso 2,3 a 3,1 en entrenados en déficit; Longland 2016 ([PMID 26817506](https://pubmed.ncbi.nlm.nih.gov/26817506/)): 2,4 superó a 1,2. El rango del apunte es razonable |
| nutricion / recuperacion | Ganar músculo sin superávit | Longland 2016 lo vio en hombres jóvenes, incluso en déficit |
| nutricion | Carbohidratos 3 a 5 g/kg; grasa 20 a 35 %; comer 1 a 3 h antes (la fuente dice 1 a 4) | Thomas, Erdman, Burke 2016, ACSM/AND/DC ([PMID 26891166](https://pubmed.ncbi.nlm.nih.gov/26891166/), [PDF](https://www.dietitians.ca/DietitiansOfCanada/media/Documents/Resources/noap-position-paper.pdf)) |
| nutricion | No hace falta ventana inmediata | Schoenfeld, Aragon, Krieger 2013 ([PMID 24299050](https://pubmed.ncbi.nlm.nih.gov/24299050/)) |
| nutricion | 400 a 800 ml por hora | Thomas 2016 (0,4 a 0,8 L/h para la mayoría de deportistas). ACSM 2007 lo daba como punto de partida para maratonistas |
| nutricion | Sodio y carbohidrato en sesiones largas con calor | Sawka 2007 (carbohidrato útil desde ~1 h); Thomas 2016 pone el sodio sobre todo si se suda mucho o se pasa de 2 h |
| nutricion | Color de la orina amarillo claro | Armstrong 1994 ([PMID 7987361](https://pubmed.ncbi.nlm.nih.gov/7987361/)); Thomas 2016 |
| recuperacion | Muchos rinden mejor con 7 a 9 h | Hirshkowitz 2015, National Sleep Foundation ([PMID 29073398](https://pubmed.ncbi.nlm.nih.gov/29073398/)): es la recomendación de salud, no un dato de rendimiento |
| recuperacion | Dormir poco empeora el rendimiento | Craven 2022 ([PMID 35708888](https://pubmed.ncbi.nlm.nih.gov/35708888/)) |
| programacion | Descansar 2 a 3 min (hasta 5) | ACSM 2009 ([PMID 19204579](https://pubmed.ncbi.nlm.nih.gov/19204579/)) usa 3 a 5 min para fuerza pesada; Singer 2024 ([PMID 39205815](https://pubmed.ncbi.nlm.nih.gov/39205815/)): para músculo, pasar de 90 s apenas suma |
| programacion | Alternar empuje y tirón ahorra tiempo | Zhang 2025 ([PMID 39903375](https://pubmed.ncbi.nlm.nih.gov/39903375/)): superseries, sesión más corta y adaptaciones similares (con más esfuerzo percibido) |
| programacion | Descarga cada 4 a 8 semanas | Práctica declarada: Bell 2023; Rogerson 2024 ([PMID 38499934](https://pubmed.ncbi.nlm.nih.gov/38499934/)). Un ensayo (Coleman 2024, [PMID 38274324](https://pubmed.ncbi.nlm.nih.gov/38274324/)) con 1 semana sin entrenar no mejoró el músculo y restó algo de fuerza |
| piernas | Las rodillas pueden pasar las puntas | Fry 2003 ([PMID 14636100](https://pubmed.ncbi.nlm.nih.gov/14636100/)) |
| piernas | Abdominales no queman grasa localizada | Vispute 2011 ([PMID 21804427](https://pubmed.ncbi.nlm.nih.gov/21804427/)), 24 personas, 6 semanas |

## Cifras sin cita y sin respaldo sólido

Se pueden dejar, pero como orientación o práctica, sin presentarlas como ciencia.

- **Superávit de 200 a 300 kcal y «añade unas 150».** No hay cifra validada (Slater 2019, [PMID 31482093](https://pubmed.ncbi.nlm.nih.gov/31482093/)); Iraki 2019 propone 10 a 20 % sobre el mantenimiento, y Helms 2023 ([PMID 37914977](https://pubmed.ncbi.nlm.nih.gov/37914977/)) vio que subir más rápido añade sobre todo grasa. El apunte ya dice «orientación habitual».
- **Unas 48 horas entre sesiones duras.** El apunte ya la llama regla práctica; no verifiqué un estudio que fije la cifra.
- **«De 2 en 2 series», 6 a 10 series para empezar, semáforo de 1 a 5, un tercio menos de series, sesión de 20 minutos.** Práctica de entrenadores.
- **Dolor máximo 3/10, series a la mitad 1 o 2 semanas, plazos de 2 a 4 semanas, 2 semanas antes de consultar** (lesiones). Criterio prudente, sin estudio que fije los números.
- **Calentamientos, series de aproximación, repeticiones y tiempos de progresiones, requisitos de habilidades** (habilidades, empuje, tirón, piernas, movilidad). No los contrasté uno a uno: casi todos se declaran como práctica.
- **Sin declarar como práctica:** «bajar en 3 segundos», elevar el talón 2 cm, umbral de 45 s en core y «los ejercicios siguientes suelen necesitar solo 1 serie de aproximación». Son de bajo riesgo.

## Notas

- Después de editar los `.md`, correr `npm run indexar`.
- «Schoenfeld 2016» y «Schoenfeld 2017» son cuatro artículos distintos (frecuencia y descansos en 2016; volumen y cargas en 2017). Si la app muestra la fuente, conviene añadir el tema.
- No revisé si el código de la app (`public/`, `src/`) repite estas mismas cifras.
