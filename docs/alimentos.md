# Tabla de alimentos

`public/datos/alimentos.json` es la fuente de todas las calorías y macros que muestra la app. Tiene 1473 alimentos y pesa 198 KB.

## Formato

`{"campos": [...], "grupos": {...}, "alimentos": [[...], ...]}`, con los campos en este orden: `id`, `nombre`, `grupo`, `kcal`, `proteina`, `carbohidrato`, `grasa`, `fibra`, `azucar`, `saturada`, `sodio_mg`, `porciones`, `otros`, `fuente`.

- Todos los valores son por 100 g de parte comestible, también en las bebidas. Los macros van en gramos y el sodio en miligramos.
- El carbohidrato es el total, con la fibra incluida.
- `null` significa que la fuente no trae el dato. No se reemplaza por 0. En un plato calculado, si a un ingrediente le falta un dato, el plato queda sin ese dato.
- `porciones` son medidas caseras con sus gramos.
- `fuente` es `usda:<fdc_id>` o `receta`.

## Fuentes

Consultadas y descargadas el 22 de diciembre de 2026.

| Fuente | Versión | Licencia | Enlace |
|---|---|---|---|
| USDA FoodData Central, SR Legacy (CSV) | abril de 2018 | Dominio público (CC0 1.0) | https://fdc.nal.usda.gov/download-datasets |
| USDA FoodData Central, Foundation Foods (JSON) | 29 de octubre de 2026 | Dominio público (CC0 1.0) | https://fdc.nal.usda.gov/download-datasets |

Cita que pide la fuente: U.S. Department of Agriculture, Agricultural Research Service. FoodData Central. fdc.nal.usda.gov.

### Por qué no está la tabla del ICBF

La Tabla de Composición de Alimentos Colombianos (TCAC) del ICBF no se usa: ni valores, ni nombres, ni porciones. Su reproducción está prohibida sin autorización.

- Edición de 2018 (ISBN 978-958-623-199-2), página legal: "Prohibida su reproducción total o parcial sin la debida autorización del ICBF."
- Edición de 2015 (ISBN 978-958-623-186-2): "Prohibida su reproducción total o parcial sin autorización del ICBF."
- Términos del portal (https://www.icbf.gov.co/instituto/politicas-portal), sobre su contenido: "Está prohibida su reproducción total o parcial, su traducción, inclusión, transmisión, almacenamiento o manipulación sin autorización previa y escrita del ... ICBF - ; así mismo se prohíbe usar los contenidos institucionales con propósitos comerciales."

Página de la tabla: https://www.icbf.gov.co/nutricion/tabla-de-composicion-de-alimentos-colombianos

Si el ICBF da autorización escrita, se pueden sumar sus alimentos con `fuente` `icbf:<código>`.

## Cómo se rehace

1. Descargar desde https://fdc.nal.usda.gov/download-datasets estos dos archivos:
   - `FoodData_Central_sr_legacy_food_csv_2018-04.zip` (SHA-256 `b80817294b8850530aaedf2e515c02593b1824f763a0ff356e5c2081643e6fd0`)
   - `FoodData_Central_foundation_food_json_2026-10-29.zip` (SHA-256 `dd414cc9f1a132626bad354ef6655972c78b44aff14f16114dc899708663c579`)
2. Descomprimir cada uno en una subcarpeta con su mismo nombre, dentro de una carpeta vacía.
3. Ejecutar `node scripts/alimentos.mjs <carpeta de descargas>`.
4. Ejecutar `node --test test/alimentos.test.js`.

La selección de alimentos, sus nombres en español y las recetas están en `scripts/alimentos.mjs`. No hay que editar el JSON a mano.

Un alimento de USDA conserva su `id` aunque se le corrija el nombre, porque el script lo toma del JSON existente. El `id` de una receta es el que está escrito en `RECETAS`.

## Cuántos hay

| Grupo | De USDA | Recetas | Total |
|---|---|---|---|
| Carnes y embutidos | 201 | 1 | 202 |
| Pescados y mariscos | 76 | 4 | 80 |
| Huevos | 12 | 4 | 16 |
| Lácteos y quesos | 66 | 0 | 66 |
| Arroz, pasta y cereales | 57 | 2 | 59 |
| Panes, arepas y galletas | 81 | 15 | 96 |
| Tubérculos y plátano | 31 | 4 | 35 |
| Legumbres | 55 | 2 | 57 |
| Verduras | 129 | 3 | 132 |
| Frutas | 79 | 1 | 80 |
| Frutos secos y semillas | 47 | 0 | 47 |
| Aceites y grasas | 27 | 0 | 27 |
| Dulces y postres | 88 | 13 | 101 |
| Bebidas | 81 | 53 | 134 |
| Salsas y condimentos | 61 | 6 | 67 |
| Platos preparados | 43 | 100 | 143 |
| Comida rápida y pasabocas | 112 | 6 | 118 |
| Suplementos | 10 | 3 | 13 |
| **Total** | **1256** | **217** | **1473** |

Datos que la fuente no trae: azúcar en 170 alimentos, fibra en 63, grasa saturada en 28 y sodio en 1.

## Recetas

Los alimentos con `fuente` `receta` son un cálculo propio, no un análisis de laboratorio. Cada uno es una suma de ingredientes de la misma tabla, con sus gramos, dividida por el peso final servido. El agua no se lista: está incluida en el peso final. La sal y el aceite que queda en el alimento sí se listan.

Los gramos de cada receta y los pesos finales son preparaciones típicas estimadas. No se pesaron en una cocina. Un plato real puede variar bastante según la casa o el restaurante.

Supuestos que conviene conocer:

- Yuca cocida y plátano maduro cocido: se asume que pesan lo mismo que crudos.
- Plátano verde asado: pierde 20 % del peso. Yuca frita: pierde 25 % y absorbe 8 g de aceite por cada 100 g de yuca cruda.
- Chicharrón: 200 g de panceta cruda dan 100 g y sueltan 50 g de manteca.
- En sancochos y sopas, la yuca y el plátano verde entran con sus valores en crudo y el peso final del plato recoge el agua.
- El ajiaco va con crema y alcaparras, sin arroz ni aguacate, y usa papa amarilla común.

## Equivalencias

USDA describe alimentos de Estados Unidos. Estos nombres colombianos usan el alimento más parecido y no son el mismo producto:

| En la tabla | Dato de USDA que usa |
|---|---|
| Queso fresco (campesino, quesito) | queso fresco |
| Queso blanco (paisa) | queso blanco |
| Queso mozzarella entero (doble crema) | mozzarella de leche entera |
| Azúcar morena (panela) | azúcar morena |
| Perlas de tapioca (almidón de yuca) | tapioca seca |
| Harina de maíz blanca precocida (arepas) | harina de maíz blanco desgerminado |
| Arequipe | dulce de leche |
| Chocolate de mesa | chocolate mexicano para bebida |
| Mora | blackberry (no es mora de Castilla) |
| Maracuyá (pulpa) | maracuyá morado o gulupa |
| Fríjol cargamanto | fríjol cranberry |
| Ahuyama | calabaza |
| Chorizo | chorizo de cerdo de Estados Unidos |

## Límites conocidos

- No hay dato de fuente para papa criolla, queso costeño, kumis, suero costeño, arracacha, tomate de árbol, granadilla, mamoncillo, borojó, chontaduro, zapote costeño, guascas ni cubios. No están en la tabla.
- Las marcas, los embutidos, los panes y las gaseosas de Colombia pueden tener otra composición que sus equivalentes de Estados Unidos. La etiqueta del producto manda.
- Las porciones salen de USDA cuando existen, con tazas y cucharadas de Estados Unidos. Cuando no hay medida, queda `100 g`. Las porciones de las recetas son estimadas.
- El arroz, la pasta, las legumbres y las carnes "cocidos" de USDA en general no llevan sal ni aceite. Para la preparación casera colombiana está "Arroz blanco casero (con aceite y sal)".
- En alcohol, vinagre, polioles, cacao, salvados y espirulina las calorías no salen de multiplicar los macros. La lista está en `test/alimentos.test.js`.

## Cómo se revisó

Las pruebas revisan la estructura, los rangos y que las calorías cuadren con los macros. Además, los nombres en español se compararon con la descripción original de USDA.

Se tomaron 60 alimentos al azar (semilla fija) y se compararon sus 8 valores contra los archivos originales, con un lector distinto del script que arma la tabla. En las recetas se rehízo la suma desde los ingredientes. Se admitió solo la diferencia del redondeo. Resultado: 60 coinciden, 0 difieren. También se leyó que cada nombre corresponda a la descripción original.

Esta revisión confirma que la tabla copia bien la fuente. No confirma los gramos de las recetas ni que un producto colombiano sea igual al de Estados Unidos.

| Alimento | Fuente | Descripción original | kcal | P / C / G | Resultado |
|---|---|---|---|---|---|
| Carne de cerdo enlatada tipo spam | usda:172951 | Luncheon meat, pork with ham, minced, canned, includes Spam (Hormel) | 315 | 13.4 / 4.6 / 26.6 | coincide |
| Jalea de fruta | usda:169642 | Jellies | 266 | 0.2 / 70 / 0 | coincide |
| Lulo (pulpa congelada) | usda:167790 | Naranjilla (lulo) pulp, frozen, unsweetened | 25 | 0.4 / 5.9 / 0.2 | coincide |
| Sardinas en aceite enlatadas | usda:175139 | Fish, sardine, Atlantic, canned in oil, drained solids with bone | 208 | 24.6 / 0 / 11.5 | coincide |
| Torta de piña invertida | usda:172703 | Cake, pineapple upside-down, prepared from recipe | 319 | 3.5 / 50.5 / 12.1 | coincide |
| Conejo asado | usda:172522 | Game meat, rabbit, domesticated, composite of cuts, cooked, roasted | 197 | 29.1 / 0 / 8.1 | coincide |
| Macarela enlatada | usda:175121 | Fish, mackerel, jack, canned, drained solids | 156 | 23.2 / 0 / 6.3 | coincide |
| Pollo apanado, pechuga | usda:170756 | Fast Foods, Fried Chicken, Breast, meat and skin and breading | 230 | 23.5 / 6 / 12.4 | coincide |
| Chocolate caliente con leche | usda:171277 | Milk, chocolate beverage, hot cocoa, homemade | 77 | 3.5 / 10.7 / 2.3 | coincide |
| Omelet de claras con espinaca | receta | cálculo desde sus ingredientes | 78 | 10.3 / 1.9 / 3.2 | coincide |
| Espárragos crudos | usda:168389 | Asparagus, raw | 20 | 2.2 / 3.9 / 0.1 | coincide |
| Carambolo | usda:171715 | Carambola, (starfruit), raw | 31 | 1 / 6.7 / 0.3 | coincide |
| Tamal tolimense | receta | cálculo desde sus ingredientes | 186 | 8.6 / 18.1 / 8.8 | coincide |
| Salsa blanca (bechamel) | usda:174525 | Sauce, homemade, white, medium | 147 | 3.8 / 9.2 / 10.6 | coincide |
| Cebolla roja | usda:790577 | Onions, red, raw | 44 | 0.9 / 9.9 / 0.1 | coincide |
| Macarrones con queso | usda:169839 | Restaurant, family style, macaroni & cheese, from kids' menu | 151 | 5.4 / 18.8 / 6.1 | coincide |
| Salsa para pizza | usda:172880 | Sauce, pizza, canned, ready-to-serve | 54 | 2.2 / 8.7 / 1.2 | coincide |
| Fríjoles con pezuña | receta | cálculo desde sus ingredientes | 115 | 7.5 / 14.5 / 3.1 | coincide |
| Salchicha tradicional mixta | usda:172968 | Frankfurter, meat | 290 | 10.3 / 4.2 / 25.8 | coincide |
| Pan de papa | usda:167943 | Bread, potato | 266 | 12.5 / 47.1 / 3.1 | coincide |
| Limonada natural con azúcar | receta | cálculo desde sus ingredientes | 37 | 0 / 9.8 / 0 | coincide |
| Higo | usda:173021 | Figs, raw | 74 | 0.8 / 19.2 / 0.3 | coincide |
| Manteca de cerdo | usda:171401 | Lard | 902 | 0 / 0 / 100 | coincide |
| Carne molida de res 95 % magra cocida | usda:171791 | Beef, ground, 95% lean meat / 5% fat, patty, cooked, broiled | 174 | 26.3 / 0 / 6.8 | coincide |
| Anón | usda:168175 | Sugar-apples, (sweetsop), raw | 94 | 2.1 / 23.6 / 0.3 | coincide |
| Pan italiano | usda:174913 | Bread, Italian | 259 | 9.5 / 48.1 / 2.7 | coincide |
| Salsa rosada | receta | cálculo desde sus ingredientes | 448 | 1 / 11.3 / 45 | coincide |
| Cúrcuma | usda:172231 | Spices, turmeric, ground | 312 | 9.7 / 67.1 / 3.3 | coincide |
| Gaseosa tipo cream soda | usda:173199 | Carbonated beverage, cream soda | 51 | 0 / 13.3 / 0 | coincide |
| Salsa teriyaki | usda:171167 | Sauce, teriyaki, ready-to-serve | 89 | 5.9 / 15.6 / 0 | coincide |
| Viudo de pescado | receta | cálculo desde sus ingredientes | 110 | 5 / 17.1 / 2.4 | coincide |
| Sancocho de gallina | receta | cálculo desde sus ingredientes | 95 | 6.1 / 12.8 / 2.2 | coincide |
| Chunchullo de cerdo cocido | usda:167856 | Pork, fresh, variety meats and by-products, chitterlings, cooked, simm | 233 | 12.5 / 0 / 20.3 | coincide |
| Carne vegetal para hamburguesa | usda:174287 | Veggie burgers or soyburgers, unprepared | 177 | 15.7 / 14.3 / 6.3 | coincide |
| Arroz parbolizado cocido | usda:169708 | Rice, white, long-grain, parboiled, enriched, cooked | 123 | 2.9 / 26.1 / 0.4 | coincide |
| Duraznos secos | usda:169934 | Peaches, dried, sulfured, uncooked | 239 | 3.6 / 61.3 / 0.8 | coincide |
| Mantequilla de marañón | usda:168597 | Nuts, cashew butter, plain, with salt added | 609 | 12.1 / 30.3 / 53 | coincide |
| Empanada de papa y arroz | receta | cálculo desde sus ingredientes | 276 | 3.9 / 37.6 / 12.9 | coincide |
| Queso ricotta entero | usda:170851 | Cheese, ricotta, whole milk | 150 | 7.5 / 7.3 / 10.2 | coincide |
| Cono de helado suave de vainilla | usda:173274 | Fast foods, vanilla, light, soft-serve ice cream, with cone | 163 | 4.2 / 26.4 / 4.9 | coincide |
| Yema de huevo cruda | usda:172184 | Egg, yolk, raw, fresh | 322 | 15.9 / 3.6 / 26.5 | coincide |
| Crema de leche para batir | usda:170859 | Cream, fluid, heavy whipping | 340 | 2.8 / 2.8 / 36.1 | coincide |
| Leche de cabra | usda:171278 | Milk, goat, fluid, with added vitamin D | 69 | 3.6 / 4.5 / 4.1 | coincide |
| Mahi mahi cocido | usda:171992 | Fish, mahimahi, cooked, dry heat | 109 | 23.7 / 0 / 0.9 | coincide |
| Piña en su jugo | usda:169126 | Pineapple, canned, juice pack, solids and liquids | 60 | 0.4 / 15.7 / 0.1 | coincide |
| Malteada de chocolate | usda:170883 | Milk shakes, thick chocolate | 119 | 3.1 / 21.2 / 2.7 | coincide |
| Café negro | usda:171890 | Beverages, coffee, brewed, prepared with tap water | 1 | 0.1 / 0 / 0 | coincide |
| Papaya | usda:169926 | Papayas, raw | 43 | 0.5 / 10.8 / 0.3 | coincide |
| Pizza de carnes y vegetales | usda:172055 | Fast Food, Pizza Chain, 14" pizza, meat and vegetable topping, regular | 244 | 11 / 25.4 / 10.9 | coincide |
| Caballa cruda | usda:175119 | Fish, mackerel, Atlantic, raw | 205 | 18.6 / 0 / 13.9 | coincide |
| Costillitas de cerdo asadas | usda:168300 | Pork, fresh, backribs, separable lean and fat, cooked, roasted | 292 | 23 / 0 / 21.5 | coincide |
| Pavo asado con piel | usda:171479 | Turkey, whole, meat and skin, cooked, roasted | 189 | 28.6 / 0.1 / 7.4 | coincide |
| Refajo | receta | cálculo desde sus ingredientes | 47 | 0.2 / 8.4 / 0 | coincide |
| Pan de centeno | usda:172684 | Bread, rye | 259 | 8.5 / 48.3 / 3.3 | coincide |
| Rábano | usda:169276 | Radishes, raw | 16 | 0.7 / 3.4 / 0.1 | coincide |
| Crocante de maní | usda:169586 | Candies, peanut brittle, prepared-from-recipe | 486 | 7.6 / 71.2 / 19 | coincide |
| Tazón tipo burrito con pollo | receta | cálculo desde sus ingredientes | 110 | 9.1 / 13.9 / 2.3 | coincide |
| Patas de pollo cocidas | usda:171119 | Chicken, feet, boiled | 215 | 19.4 / 0.2 / 14.6 | coincide |
| Malteada de vainilla | usda:173226 | Shake, fast food, vanilla | 148 | 3.4 / 19.6 / 6.5 | coincide |
| Burrito de fríjol y queso de comida rápida | usda:172039 | Fast foods, burrito, with beans and cheese | 205 | 7.4 / 31.2 / 6.1 | coincide |
