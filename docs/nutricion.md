# Cómo funciona Nutrición

Tres principios:

1. **La IA mira, la tabla cuenta.** Gemini dice qué hay en el plato y cuánto parece haber. Las calorías y los macros salen siempre de la tabla de alimentos (`public/datos/alimentos.json`, hecha con fuentes oficiales, ver `docs/alimentos.md`), nunca de la IA.
2. **Todo se puede corregir en un toque**, y la app aprende de la corrección.
3. **Cada cifra lleva su margen.** Una foto no es una báscula: los estudios de estimación por foto encuentran errores del 20 al 35 % por comida, así que la app muestra un rango y no una precisión que no tiene.

## Datos

Nutrientes, siempre en este orden: `NUTRIENTES = ['kcal', 'p', 'c', 'g', 'fibra', 'azucar', 'saturada', 'sodio']` (energía en kcal, sodio en mg, lo demás en gramos; `g` es grasa). Un valor que la fuente no trae es `null`, nunca 0.

```js
// Alimento, ya leído de la tabla. v: valores por 100 g
{ id: 'arroz-blanco-cocido', nombre: 'Arroz blanco cocido', grupo: 'granos', v: [130, 2.7, 28.2, 0.3, 0.4, 0.1, 0.1, 1], porciones: [['1 taza', 158]], otros: 'blanco', fuente: 'usda:168878' }

S.comidas = [{ id, t, dia: '2026-12-22', comida: 'almuerzo', items: [ITEM], foto: idFoto | null, nota: '' }]
// ITEM. v: totales de esa cantidad, ya multiplicados y congelados: si la tabla cambia, tu historial no
{ id: 'arroz-blanco-cocido', nombre: 'Arroz blanco cocido', g: 180, v: [...8], origen: 'foto', min: 140, max: 220, seguro: 0.86 }
// origen: 'peso' (pesado), 'etiqueta', 'codigo', 'porcion' (medida casera), 'texto', 'foto', 'foto-texto', 'receta', 'rapido' (solo macros, sin alimento)

S.nutricion = {
  plan: { objetivo: 'bajar' | 'mantener' | 'subir', ritmo: 0.5, vida: 0..3, proteina: 1.8, dieta: 'normal' | 'proteina' | 'baja-carbo' | 'vegetariana' | 'vegana', entreno: true, ajuste: true, ocultar: false, evita: ['mariscos'],
    comidas: [{ id: 'desayuno', nombre: 'Desayuno', parte: 0.25 }, { id: 'almuerzo', nombre: 'Almuerzo', parte: 0.35 }, { id: 'cena', nombre: 'Cena', parte: 0.25 }, { id: 'merienda', nombre: 'Meriendas', parte: 0.15 }] },
  meta: { kcal, p, c, g, fibra, agua, manual: false, calculo: 2, t },   // promedio de la semana; metaDe() la reparte entre días de entreno y descanso
  gasto: null | { kcal, dias, t },                          // gasto real medido, cuando ya se puede
  ajustes: [{ t, antes, despues, motivo }],
  factores: { 'arroz-blanco-cocido': { k: 1.12, n: 4 } },   // lo que aprendió de tus correcciones a las fotos
  porciones: { 'arroz-blanco-cocido': [['Mi taza', 170]] },
  propios: [ALIMENTO con id 'mio-…', y codigo si salió de un código de barras], recetas: [{ id: 'receta-…', nombre, porciones: 4, items: [{ id, g }] }],
  favoritos: [id], menu: { '2026-12-23': [{ comida: 'almuerzo', items: [{ id, g }], fija: false, hecha: false }] }, compras: { clave: true },
}
S.agua = { '2026-12-22': 1500 }            // ml
S.diasComida = { '2026-12-21': 'incompleto' | 'completo' }   // solo si la persona lo dijo; si no, se deduce
S.ayuno = null | { inicio: t, horas: 16 }
```

## Metas

- Basal (Mifflin-St Jeor): `10·kg + 6,25·cm − 5·edad + 5` en hombres, `− 161` en mujeres.
- Gasto: basal × 1,4 / 1,5 / 1,65 / 1,85 según el día sin contar entrenos (sentado, a ratos de pie, de pie casi siempre, trabajo físico), más los entrenos: 4 kcal por kg y hora, promediadas en la semana con los días y la duración del perfil. Cuando hay gasto medido, manda el medido. Antes un solo factor mezclaba las dos cosas y a quien entrena 6 días y trabaja sentado le sumaba unas 300 kcal de más, todas en carbohidratos.
- Objetivo: bajar 0,25 a 1 % del peso por semana, subir 0,125 a 0,5 %; 7700 kcal por kg. El déficit nunca pasa del 25 % del gasto y el superávit del 15 %. Piso: el mayor entre el basal y 1500 kcal en hombres o 1200 en mujeres. Menores de 18 años: solo mantener.
- Proteína: 1,6 a 2,2 g por kg (por defecto 2,0 al bajar y 1,8 al subir o mantener). Por encima de un índice de masa corporal de 27, cada kilo de más cuenta una cuarta parte: así no hay un salto al cruzar el límite.
- Grasa: 30 % de la energía, o 25 % al bajar para dejar sitio a la proteína y a los carbohidratos; mínimo 0,7 g por kg. En baja en carbohidratos, los carbohidratos se quedan en el 20 %. El resto son carbohidratos, que suelen quedar entre 3 y 5 g por kg.
- Por comida: cada una lleva la misma parte de la energía y de los tres macros (25, 35, 25 y 15 %, editable).
- Aviso si el déficit pasa de 500 kcal al día.
- Fibra: 14 g por cada 1000 kcal. Agua: 33 ml por kg, redondeado a 250 ml, como referencia editable.
- Días de entreno: 10 % más de energía, toda en carbohidratos, y los de descanso bajan lo justo para que la semana sume igual.

### De dónde salen estos números

| Decisión | Fuente |
|---|---|
| Día sentado o ligero 1,40 a 1,69, moderado 1,70 a 1,99, intenso 2,00 a 2,39 veces el basal | [FAO, OMS y UNU, necesidades de energía](https://www.fao.org/4/Y5686e/y5686e07.htm) |
| La fuerza cuesta entre 3,5 y 6 veces el reposo; se usa 5 y se resta lo que ya se gastaba | [Revisión de 2024 sobre el gasto de la fuerza](https://link.springer.com/article/10.1007/s40279-024-02047-8) |
| Ninguna fórmula del basal acierta siempre en deportistas: por eso manda el gasto medido | [O'Neill 2023](https://pubmed.ncbi.nlm.nih.gov/37632665/) |
| Proteína: el beneficio medio se estabiliza cerca de 1,6 g por kg, con margen hasta 2,2 | [Morton 2018](https://pubmed.ncbi.nlm.nih.gov/28698222/), [ISSN 2017](https://pubmed.ncbi.nlm.nih.gov/28642676/) |
| Más proteína en déficit, con beneficio pequeño por cada gramo extra | [Metarregresión de 2025](https://doi.org/10.1519/SSC.0000000000000888), [ISSN 2017, dietas](https://pubmed.ncbi.nlm.nih.gov/28630601/) |
| Rangos de energía para adultos: 45 a 65 % carbohidratos, 20 a 35 % grasa, 10 a 35 % proteína | [Academias Nacionales de EE. UU.](https://www.ncbi.nlm.nih.gov/books/NBK610333/) |
| Grasa hasta el 30 % de la energía | [OMS 2023](https://www.who.int/news/item/17-07-2023-who-updates-guidelines-on-fats-and-carbohydrates) |
| No bajar mucho la grasa: cerca del 20 % se vio menos testosterona en hombres (pocos estudios y pequeños) | [Whittaker y Wu 2021](https://arxiv.org/pdf/2204.00007) |
| Con la proteína igualada, más carbohidratos no dieron más músculo (certeza baja) | [Henselmans 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC13018098/) |
| Un superávit grande añade sobre todo grasa | [Helms 2023](https://pubmed.ncbi.nlm.nih.gov/37914977/) |
| Un déficit de unas 500 kcal frena la ganancia de músculo, no la de fuerza | [Murphy y Koehler 2022](https://pubmed.ncbi.nlm.nih.gov/34623696/) |
| Unos 0,4 g de proteína por kg en cada una de 4 comidas es una guía práctica, no un límite | [Schoenfeld y Aragon 2018](https://pubmed.ncbi.nlm.nih.gov/29497353/) |

Los porcentajes exactos (1,4 a 1,85; 25 y 30 % de grasa; una cuarta parte del peso de más) son decisiones de la app dentro de esos rangos.

## Ajuste semanal

Tendencia del peso: media móvil exponencial con factor 0,1 por día. Gasto real = energía media de los días completos − (cambio de la tendencia en kg × 7700) / días, con 14 a 28 días. Se mezcla con la fórmula según cuántos días completos haya (con 21 o más manda lo medido). Pide 5 días completos y 3 pesajes en la última semana y media; si no, no toca nada y dice qué falta. Cada ajuste cambia como máximo 150 kcal. Un día es completo si tiene dos comidas o más y llega al 60 % de la meta, o si la persona lo marca.

## Margen de error

| Cómo se registró | Margen |
|---|---|
| Pesado | 5 % |
| Etiqueta o código de barras | 10 % |
| Medida casera de la tabla | 15 % |
| Foto con descripción, o texto | 20 % |
| Solo foto | 30 % |

Si la IA da un rango más ancho, vale ese. El margen del día es el promedio de los margenes según la energía de cada alimento.

## Foto, texto y etiqueta: `POST /api/comida`

```js
{ modo: 'foto', fotos: [base64, base64?], texto: 'sin aceite', plato: 26 | null }   // plato: diámetro en cm
{ modo: 'texto', texto: 'dos huevos, una arepa con queso y café con leche' }
→ { nombre: 'Almuerzo con pollo', items: [{ nombre: 'Arroz blanco', g: 180, min: 140, max: 220, unidades: null, seguro: 0.86, supuesto: false, id: 'arroz-blanco-cocido', otras: ['arroz-con-coco', …hasta 5 ids] }],
    preguntas: [{ texto: '¿El pollo llevaba aceite?', opciones: [{ texto: 'Una cucharada', id: 'aceite-vegetal', g: 10 }, { texto: 'No', id: null, g: 0 }] }], aviso: '' }
{ modo: 'etiqueta', fotos: [base64] }
→ { nombre, marca, porcion: 30, por: 'porcion' | '100g', v: [...8 por 100 g, ya convertidos], dudas: ['fibra'] }
{ modo: 'ideas', queda: { kcal, p, c, g }, tengo: 'huevos, arroz y atún', dieta, evita: [] }
→ { ideas: [{ nombre, como: 'dos frases', items: [{ id, g }] }] }   // 3 ideas; los gramos finales los cuadra el teléfono
```

Cómo encuentra cada alimento (RAG): Gemini describe el plato con nombre, preparación, si está crudo o cocido y gramos con mínimo y máximo de la porción visible. Cada nombre se busca en la tabla por palabras (BM25) y por significado (vectores de 256 números) y las dos listas se unen por posición. Suben los que coinciden en estado y preparación. Si los primeros quedan muy parejos, una segunda llamada corta a Gemini, solo con texto, elige entre ellos. Si nada se parece lo suficiente, el alimento llega sin `id` y la persona lo busca.

## Código de barras

El teléfono lee el código con la cámara (EAN-13, EAN-8 y UPC-A) y pide el producto a [Open Food Facts](https://world.openfoodfacts.org) (datos abiertos con licencia ODbL). Solo viaja el número del código. Los datos los escribe la gente: la app avisa si la energía no cuadra con los macros.

## Qué no hace

No diagnostica ni reemplaza a un nutricionista. Con embarazo, lactancia, diabetes, un trastorno de la alimentación u otra condición médica, las metas las pone un profesional. Las calorías se pueden ocultar.
