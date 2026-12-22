// Arma public/datos/alimentos.json a partir de las descargas oficiales de USDA FoodData Central.
// Uso: node scripts/alimentos.mjs <carpeta de descargas>   (ver docs/alimentos.md)
// Todos los números salen de la fuente o de RECETAS, que es un cálculo propio sobre esos mismos números.
import { readFileSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const CAMPOS = ['id', 'nombre', 'grupo', 'kcal', 'proteina', 'carbohidrato', 'grasa', 'fibra', 'azucar', 'saturada', 'sodio_mg', 'porciones', 'otros', 'fuente'];
const GRUPOS = {
  carnes: 'Carnes y embutidos', pescado: 'Pescados y mariscos', huevos: 'Huevos', lacteos: 'Lácteos y quesos', granos: 'Arroz, pasta y cereales',
  panes: 'Panes, arepas y galletas', tuberculos: 'Tubérculos y plátano', legumbres: 'Legumbres', verduras: 'Verduras', frutas: 'Frutas',
  'frutos-secos': 'Frutos secos y semillas', grasas: 'Aceites y grasas', dulces: 'Dulces y postres', bebidas: 'Bebidas', salsas: 'Salsas y condimentos',
  platos: 'Platos preparados', rapida: 'Comida rápida y pasabocas', suplementos: 'Suplementos',
};

// Cada línea: fdc_id|nombre|otros nombres|porciones
// porciones (opcional, separadas por ;):
//   @sustantivo          usa ese sustantivo para las medidas por tamaño o unidad de la fuente
//   etiqueta~expresión   toma la medida de la fuente cuyo texto coincida, con esa etiqueta
//   etiqueta=gramos      medida fija propia (solo para lo que la fuente no trae)
const ALIMENTOS = {
  huevos: `
171287|Huevo crudo|huevo de gallina entero fresco|@huevo
173424|Huevo cocido|duro tibio sancochado|@huevo
173423|Huevo frito|estrellado fritos|@huevo
172187|Huevo revuelto|revueltos perico|@huevo
172185|Tortilla de huevo (omelet)|tortilla francesa|1 omelet~large
172186|Huevo pochado|escalfado|@huevo
172183|Clara de huevo cruda|claras albúmina|1 clara~large
172203|Clara de huevo pasteurizada|claras líquidas de caja
172184|Yema de huevo cruda|yemas|1 yema~large
172191|Huevo de codorniz crudo|huevitos|1 huevo de codorniz~egg
172189|Huevo de pato crudo||@huevo
172188|Huevo entero en polvo|deshidratado
`,
  lacteos: `
171265|Leche entera|vaca líquida
171267|Leche semidescremada (2 %)|deslactosada parcialmente
170872|Leche baja en grasa (1 %)|semidescremada light
171269|Leche descremada|desnatada sin grasa
171272|Leche en polvo descremada|instantánea
170876|Leche en polvo entera|
172194|Leche evaporada|
170878|Leche evaporada descremada|
171275|Leche condensada|
170879|Leche achocolatada entera|chocolatada
170881|Leche achocolatada baja en grasa|chocolatada light
171278|Leche de cabra|
170874|Suero de mantequilla (buttermilk)|leche cortada
171284|Yogur natural entero|yogurt
170886|Yogur natural bajo en grasa|yogurt light
170887|Yogur natural descremado|yogurt sin grasa
171304|Yogur griego natural entero|yogurt
170903|Yogur griego natural semidescremado|yogurt
170894|Yogur griego natural descremado|yogurt sin grasa proteico
170905|Yogur griego con fruta entero|yogurt
170901|Yogur griego de fresa descremado|yogurt
170902|Yogur griego de vainilla descremado|yogurt
170888|Yogur de vainilla bajo en grasa|yogurt
171286|Yogur de frutas bajo en grasa|yogurt fresa mora melocotón
170908|Helado de yogur|frozen yogurt|
172223|Queso fresco|campesino quesito blando
172224|Queso blanco|paisa prensado
2647441|Queso Oaxaca|hilado de tiras pera
170845|Queso mozzarella entero|doble crema
171244|Queso mozzarella semidescremado|bajo en humedad pizza
169051|Queso mozzarella sin grasa|light
173414|Queso cheddar|amarillo
171292|Queso cheddar reducido en grasa|light
171247|Queso parmesano rallado|
170848|Queso parmesano en bloque|madurado
170898|Queso cotija|añejo salado
172222|Queso seco|duro salado
173420|Queso feta|
2259796|Queso feta desmoronado|
171241|Queso gouda|holandés
173419|Queso edam|
171251|Queso suizo|emmental
171242|Queso gruyere|
172177|Queso brie|
172178|Queso camembert|
172175|Queso azul|
173435|Queso de cabra blando|
170850|Queso provolone|
171248|Queso ricotta semidescremado|requesón
170851|Queso ricotta entero|requesón
172179|Queso cottage entero|requesón granulado
172182|Queso cottage 2 %|requesón light
173418|Queso crema|untable
169079|Queso crema bajo en grasa|light
172207|Queso crema sin grasa|
170853|Queso americano procesado|amarillo tajado
170855|Queso suizo procesado|fundido
171254|Queso fundido para untar|
171255|Crema de leche mitad y mitad|half and half
170857|Crema de leche liviana|para café
170859|Crema de leche para batir|entera espesa nata
171257|Crema agria|suero sour cream
171256|Crema agria reducida en grasa|light
170860|Crema chantillí en aerosol|batida
173461|Arequipe|dulce de leche manjar
171263|Crema no láctea en polvo|para café
`,
  grasas: `
171413|Aceite de oliva|extra virgen
172336|Aceite de canola|colza
171029|Aceite de maíz|
171411|Aceite de soya|soja vegetal
171025|Aceite de girasol|
171410|Aceite de maní|cacahuate
171412|Aceite de coco|
173573|Aceite de aguacate|
171016|Aceite de ajonjolí|sésamo
171015|Aceite de palma|
167702|Aceite de linaza|
173410|Mantequilla con sal|
173430|Mantequilla sin sal|
173411|Mantequilla batida|
171314|Ghee|mantequilla clarificada
171401|Manteca de cerdo|
171400|Sebo de res|grasa
172345|Grasa de tocineta|
172346|Margarina en barra|
172347|Margarina en tarro|untable
171415|Margarina baja en grasa|light esparcible
173581|Mantequilla light con sal|
173582|Esparcible vegetal 60 % grasa|margarina
173584|Manteca vegetal|shortening
171009|Mayonesa|
173594|Mayonesa light|
171443|Mayonesa reducida en grasa con oliva|light
`,
  'frutos-secos': `
170567|Almendras|
170158|Almendras tostadas sin sal|
168596|Almendras tostadas con sal|
170162|Marañón crudo|anacardo cajú
169421|Marañón tostado con sal|anacardo cajú
170187|Nueces|nogal castilla
170182|Nueces pecanas|
170569|Nuez del Brasil|castaña
170178|Nueces de macadamia|
170581|Avellanas|
170591|Piñones|
170184|Pistachos crudos|
169426|Pistachos tostados con sal|
170185|Pistachos tostados sin sal|
172430|Maní crudo|cacahuate
173806|Maní tostado sin sal|cacahuate
174262|Maní tostado con sal|cacahuate
174261|Maní frito con sal|cacahuate
174260|Maní cocido con sal|
170585|Mezcla de frutos secos sin sal|mixtos surtido
168599|Mezcla de frutos secos con sal|mixtos surtido
167561|Mezcla de maní, pasas y semillas|trail mix
167969|Mezcla de frutos secos con chocolate|trail mix
170554|Semillas de chía|chia
169414|Linaza|semillas de lino
170148|Semillas de cáñamo|hemp
170562|Semillas de girasol|pipas
169417|Semillas de girasol tostadas con sal|
170556|Semillas de calabaza|pepitas ahuyama zapallo
169415|Semillas de calabaza tostadas con sal|pepitas
170150|Ajonjolí|sésamo
170151|Ajonjolí tostado|sésamo
170189|Tahini|pasta de ajonjolí sésamo
170169|Coco fresco|pulpa rallado
170170|Coco deshidratado sin azúcar|rallado
170173|Leche de coco enlatada|
170172|Leche de coco fresca|
170580|Crema de coco sin azúcar|
170171|Crema de coco endulzada|
170190|Castañas asadas|
174266|Mantequilla de maní cremosa|crema cacahuate
174265|Mantequilla de maní crujiente|crema cacahuate trozos
172470|Mantequilla de maní sin sal|natural
172458|Mantequilla de maní reducida en grasa|light
168588|Mantequilla de almendras|crema
168597|Mantequilla de marañón|crema anacardo
170155|Mantequilla de semillas de girasol|crema
`,
  frutas: `
173944|Banano|guineo banana cambur|@banano
171688|Manzana con cáscara||@manzana
171689|Manzana sin cáscara|pelada|@manzana
168203|Manzana verde|granny smith|@manzana
169118|Pera||@pera
169097|Naranja||@naranja
169105|Mandarina|tangerina|@mandarina
167746|Limón sin cáscara|amarillo|@limón
168155|Limón Tahití|lima limón verde|@limón
173033|Toronja|pomelo|@toronja
167754|Pomelo gigante|pummelo
169124|Piña|ananá
169926|Papaya||@papaya
169910|Mango|manga|@mango
169092|Melón cantalupo|
169911|Melón verde|honeydew
167765|Sandía|patilla melancia
167762|Fresas|frutillas|@fresa
173946|Mora|zarzamora
171711|Arándanos|blueberry agraz
167755|Frambuesas|
171722|Arándano rojo|cranberry
174683|Uvas|verdes rojas
171719|Cerezas|
169914|Nectarina||@nectarina
169928|Durazno|melocotón|@durazno
169949|Ciruela||@ciruela
171697|Albaricoque|chabacano|@albaricoque
168153|Kiwi||@kiwi
171705|Aguacate|palta|@aguacate
171706|Aguacate Hass||@aguacate
171707|Aguacate de cáscara lisa (Florida)|papelillo criollo|@aguacate
173044|Guayaba||@guayaba
167761|Guanábana|
167790|Lulo (pulpa congelada)|naranjilla
169108|Maracuyá (pulpa)|gulupa parchita|@fruta
173043|Uchuva|uvilla aguaymanto
168176|Feijoa||@feijoa
167763|Tamarindo|
173021|Higo|breva|@higo
169134|Granada||@granada
167750|Tuna (fruta de nopal)|higo chumbo|@tuna
169941|Caqui|persimón|@caqui
171715|Carambolo|fruta estrella|@carambolo
169086|Lychee|litchi mamón chino|@lychee
174687|Yaca (jackfruit)|
171714|Fruto del pan|árbol de pan
167760|Zapote mamey|sapote|@zapote
167759|Níspero|sapodilla zapote chico|@níspero
173953|Chirimoya|anón|@chirimoya
168175|Anón|saramuyo sugar apple|@anón
168154|Kumquat|naranja china
169908|Níspero japonés|loquat
167758|Ruibarbo|
173961|Salsa de arándano enlatada|
171723|Arándanos rojos secos|cranberry deshidratado
168165|Uvas pasas|pasas negras
168164|Uvas pasas rubias|sultanas
171726|Dátiles|deglet
168191|Dátiles medjool|
174665|Higos secos|
168162|Ciruelas pasas|
173941|Albaricoques secos|orejones
169934|Duraznos secos|orejones
171691|Manzana deshidratada|
169091|Mango deshidratado endulzado|
168849|Plátano en hojuelas dulces (banana chips)|banano chips
173032|Bayas de goji|
167781|Fruta cristalizada|confitada
169112|Duraznos en almíbar|enlatados melocotón
169930|Duraznos en su jugo|enlatados
169944|Piña en almíbar|enlatada
169126|Piña en su jugo|enlatada
169939|Peras en almíbar|enlatadas
169927|Papaya en almíbar|calada
167764|Ensalada de frutas tropicales en almíbar|enlatada
174668|Coctel de frutas en su jugo|enlatado
173960|Cerezas en almíbar|enlatadas
167766|Cerezas marrasquino|confitadas
`,
  bebidas: `
173647|Agua|de la llave potable
174842|Soda|agua con gas club
174852|Gaseosa cola|refresco
174850|Gaseosa cola sin azúcar|light zero dieta
173205|Gaseosa lima limón|refresco blanca
174854|Gaseosa de naranja|refresco
173203|Gaseosa de uva|refresco
174846|Ginger ale|
171869|Agua tónica|
171871|Root beer|
173199|Gaseosa tipo cream soda|kola colombiana
174828|Gaseosa cítrica con cafeína|
174821|Bebida energizante|energética
174822|Bebida energizante sin azúcar|energética zero
171890|Café negro|tinto americano
171889|Café descafeinado|tinto
171891|Café espresso|expreso
171893|Café instantáneo en polvo|soluble
171880|Café con leche embotellado dulce|frío
173227|Té negro|
171917|Té verde|
174156|Té de manzanilla|aromática
173232|Infusión de hierbas|aromática tisana
171946|Té de jamaica|flor agua
171888|Té frío con limón dulce|helado
171885|Té verde embotellado sin azúcar|dieta
174128|Té verde embotellado dulce|
174863|Malta sin alcohol|pony bebida de cebada
169098|Jugo de naranja natural|zumo
169100|Jugo de naranja de caja|néctar zumo
169925|Jugo de mandarina natural|zumo
167747|Jugo de limón|zumo
168156|Jugo de limón Tahití|lima zumo
173039|Jugo de toronja natural|pomelo
169110|Jugo puro de maracuyá|zumo concentrado sin agua
173933|Jugo de manzana de caja|zumo
173042|Jugo de uva|zumo
168187|Jugo de piña|zumo
167787|Jugo de granada|
167753|Jugo de ciruela pasa|
168117|Jugo de arándano sin azúcar|cranberry
171903|Coctel de arándano|cranberry endulzado
170491|Jugo de zanahoria|
170458|Jugo de tomate|
170174|Agua de coco|fresca
174831|Agua de coco envasada|
167784|Néctar de guayaba|jugo de caja
168196|Néctar de guanábana|jugo de caja
167785|Néctar de mango|jugo de caja
168185|Néctar de durazno|jugo de caja melocotón
169107|Néctar de papaya|jugo de caja
174151|Refresco de frutas envasado|punch
174861|Limonada en polvo preparada|refresco instantáneo
173217|Limonada preparada de concentrado|
174862|Limonada de lima preparada|limeade
171941|Horchata|
168749|Cerveza light|
168746|Cerveza|pola rubia
171906|Cerveza fuerte|alta graduación
173190|Vino tinto||1 copa~serving
174837|Vino blanco||1 copa~serving
171908|Vino rosado|
174815|Licor destilado 40 % (ron, vodka, whisky)|aguardiente trago ginebra tequila|1 trago~jigger
175097|Licor de café|
175098|Crema de café con licor|
167723|Sake|
168752|Piña colada preparada|coctel
169574|Daiquirí preparado|coctel
174832|Bebida de almendras sin azúcar|leche vegetal
168751|Bebida de almendras con vainilla dulce|leche vegetal
174820|Bebida de almendras con chocolate|leche vegetal
175215|Bebida de soya sin azúcar|leche de soja vegetal
172456|Bebida de soya original|leche de soja vegetal
174295|Bebida de soya con chocolate|leche de soja
2257046|Bebida de avena sin azúcar|leche vegetal
171942|Bebida de arroz sin azúcar|leche vegetal
174116|Bebida de coco endulzada|leche vegetal
174118|Leche con sirope de chocolate|
174867|Leche con malta chocolatada|
171879|Leche con cocoa en polvo azucarada|chocolisto milo cacao
171277|Chocolate caliente con leche|cocoa casero
`,
  salsas: `
168556|Salsa de tomate (kétchup)|catsup
172234|Mostaza|
174524|Salsa mexicana de tomate (pico de gallo)|ají
171825|Salsa para carne tipo steak|
174523|Salsa BBQ|barbacoa
171610|Salsa inglesa|worcestershire
174277|Salsa de soya|soja china
172473|Salsa de soya baja en sodio|soja
171167|Salsa teriyaki|
174527|Salsa picante|ají hot
171186|Salsa sriracha|picante
174531|Salsa de pescado|
174529|Salsa de ostras|
172886|Salsa hoisin|
174066|Salsa agridulce|
171826|Salsa tártara|
174067|Salsa coctel|
171832|Dip de fríjol|
171579|Pesto refrigerado|albahaca
171580|Pesto en frasco|albahaca
171192|Salsa de tomate para pasta|marinara napolitana
172880|Salsa para pizza|
170054|Salsa de tomate natural enlatada|
170546|Puré de tomate enlatado|
171191|Salsa de queso|
174525|Salsa blanca (bechamel)|
174289|Hummus|garbanzo
169055|Aderezo césar|
173592|Aderezo ranch|
171019|Aderezo italiano|
171405|Aderezo italiano reducido en grasa|light
171402|Aderezo mil islas|rosada
171043|Aderezo de miel y mostaza|
171006|Aderezo de ajonjolí|sésamo
171417|Vinagreta casera|aceite y vinagre
172237|Vinagre blanco|
173469|Vinagre de manzana|sidra
172241|Vinagre balsámico|
173468|Sal|de mesa
171319|Chile en polvo|
171325|Ajo en polvo|
171327|Cebolla en polvo|
170923|Comino|
171328|Orégano seco|
171329|Paprika|pimentón en polvo
170931|Pimienta negra|
171320|Canela en polvo|
172231|Cúrcuma|azafrán de raíz
170924|Curry en polvo|
170926|Jengibre en polvo|
171562|Caldo de pollo en polvo|consomé cubo sobre
171560|Caldo de res en polvo|consomé cubo sobre
174536|Caldo de pollo líquido|consomé
171538|Caldo de res líquido|consomé
171583|Caldo de verduras|consomé
172238|Alcaparras|
168561|Pepinillo dulce picado|relish
168558|Pepinillos en vinagre|encurtidos
169096|Aceitunas verdes|
169094|Aceitunas negras|
167717|Extracto de levadura para untar|
`,
  dulces: `
169655|Azúcar blanca|refinada de mesa
168833|Azúcar morena|panela moreno mascabado
169656|Azúcar pulverizada|glass impalpable
170674|Azúcar turbinado|cruda de caña
169640|Miel de abejas|
169661|Miel de maple|arce jarabe
167743|Miel de caña|melao sirope
168820|Melaza|
170277|Sirope de agave|
168837|Jarabe de maíz|glucosa
169578|Sirope para pancakes|miel de panqueques
174117|Sirope de chocolate|salsa
168841|Salsa de caramelo|sundae topping
169641|Mermelada|jalea de fruta
167706|Mermelada reducida en azúcar|light
169642|Jalea de fruta|jalea
168000|Crema de avellanas con chocolate|nutella untable
169593|Cocoa en polvo sin azúcar|cacao
167999|Chocolate de mesa con azúcar|pastilla
167587|Chocolate con leche|chocolatina
170271|Chocolate oscuro 45 a 59 % cacao|amargo chocolatina
170272|Chocolate oscuro 60 a 69 % cacao|amargo chocolatina
170273|Chocolate oscuro 70 a 85 % cacao|amargo chocolatina
167571|Chocolate blanco|
167568|Chocolate amargo sin azúcar|repostería
168754|Chocolate con almendras|
168755|Chocolate con arroz crocante|
168001|Maní cubierto de chocolate|
169576|Pasas cubiertas de chocolate|
169059|Chocolate con caramelo y nueces|
167974|Caramelos blandos|toffee dulce de leche
167990|Dulces duros|bombones confites colombinas
167989|Gomas|gomitas masmelos de fruta
167995|Masmelos|malvaviscos
167991|Grageas de gelatina|jelly beans
168771|Chicle|goma de mascar
169882|Chicle sin azúcar|
169586|Crocante de maní|turrón de maní casero
169585|Barra de maní|cocada de maní
170282|Cocada|dulce de coco
167987|Fudge de chocolate casero|
169060|Turrón de almendras|nougat
167996|Halva|
167541|Lámina de fruta deshidratada|fruit leather rollo
168809|Helado de chocolate|
167575|Helado de vainilla|
168810|Helado de fresa|
167572|Helado de vainilla light|bajo en grasa
167981|Helado suave de vainilla|máquina
169632|Paleta de fruta|helado de agua
168813|Paleta de hielo|bolis
167577|Sorbete de naranja|sherbet
172226|Sándwich de helado|
168777|Mousse de chocolate|
167574|Flan de caramelo|
169595|Natilla horneada de huevo|
168782|Arroz con leche envasado|
169608|Pudín de vainilla|natilla
168778|Pudín de chocolate|
169599|Gelatina sin sabor en polvo|colágeno
172713|Brownie|
174934|Torta de chocolate con cubierta|ponqué pastel
174945|Torta amarilla con cubierta|ponqué pastel cumpleaños
172706|Bizcocho esponjoso|ponqué
172704|Ponqué de mantequilla|pound cake
172711|Cheesecake|tarta de queso
174939|Torta de frutas|ponqué negro envinado
172703|Torta de piña invertida|
172694|Torta blanca de claras (angel food)|
174943|Ponquecito relleno de crema|
175011|Pastel de manzana|pie tarta
172785|Pie de limón|tarta
175021|Pie de nuez|
172783|Pie de natilla|tarta
172787|Pie de calabaza|ahuyama
174992|Dona glaseada|donut rosquilla
174990|Dona sencilla|donut
172757|Dona rellena de crema|donut
172759|Dona rellena de mermelada|donut
167534|Eclair de crema|profiterol
172754|Hojaldre danés de queso|
172753|Hojaldre danés de canela|
175033|Rollo dulce de queso|
167940|Rollo de canela|
175032|Strudel de manzana|
175000|Cono de helado de oblea|barquillo
175001|Cono de helado dulce|
167528|Pastelito de guayaba|hojaldre
`,
  panes: `
174924|Pan blanco tajado|molde
174925|Pan blanco tostado|
172688|Pan integral tajado|
172689|Pan integral tostado|
168013|Pan multicereal|de granos
172686|Pan de trigo|moreno
172684|Pan de centeno|
172678|Pan de avena|
172673|Pan de huevo|aliñado
172675|Pan francés|baguette
174913|Pan italiano|
167943|Pan de papa|
172680|Pan de uvas pasas|
167935|Pan dulce|mestiza aliñado
167944|Pan de queso|
174078|Pan bolillo|francés pequeño|1 pan~piece
174099|Pan blanco sin gluten|
167945|Focaccia|
174915|Pan pita|árabe
174916|Pan pita integral|árabe
171845|Pan naan|
171844|Chapati|roti
172793|Pan de mesa individual (mogolla)|bollo rollo
172794|Mogolla integral|bollo
172796|Pan para hamburguesa o perro|perro caliente
174090|Pan para hamburguesa integral|
174899|Bagel|rosquilla de pan
174987|Croissant de mantequilla|cruasán
174989|Croissant de queso|cruasán
172762|Muffin inglés integral|
174994|Muffin inglés|
172765|Muffin de arándanos|ponqué
175002|Muffin de maíz|
175009|Pancake casero|panqueque hotcake
172771|Pancake congelado|panqueque
175039|Waffle casero|gofre
175038|Waffle congelado|gofre
174998|Tostada francesa|
175037|Tortilla de harina|wrap
174081|Tortilla integral|wrap
175036|Tortilla de maíz|
172800|Concha para taco|taco crocante
167525|Tostada de maíz|
174928|Pan rallado|apanadura miga
172751|Crutones|
174929|Palitos de pan|grisines
172670|Biscuit|panecillo de mantequilla
168070|Arepa de maíz sencilla|blanca|1 arepa mediana~piece
167527|Pan de torta salvadoreño|ponqué
172746|Galletas de soda|saltinas
167942|Galletas de soda integrales|saltinas
174982|Galletas saladas redondas|ritz
174975|Galletas de queso|
174983|Galletas saladas rellenas de queso|sándwich
174984|Galletas saladas rellenas de maní|sándwich
172749|Galletas integrales|
174985|Galletas de trigo|
171856|Galletas de agua|
174977|Tostadas melba|calados
174981|Calados|rusk tostada
172739|Pan crujiente de centeno|
174980|Galletas de leche|
171867|Galletas María|
174957|Galletas graham|
174950|Galletas de mantequilla|
174971|Galletas de azúcar|
174967|Galletas tipo shortbread|mantecada
172716|Galletas con chips de chocolate|chispas
172718|Galletas de chocolate con crema|oreo sándwich
172737|Galletas de vainilla con crema|sándwich
172736|Barquillos con crema|wafer obleas rellenas
172725|Galletas de avena|
172727|Galletas de mantequilla de maní|
172721|Galletas rellenas de higo|
171847|Cocadas horneadas|macaroon
174974|Galletas de vainilla pequeñas|wafers
171866|Palitos de galleta con chocolate|
172791|Masa filo|
172790|Masa de hojaldre cruda|
172802|Masa para wonton|
167932|Masa para pie cruda|tarta
`,
  granos: `
169701|Maíz peto cocido|trillado blanco mazamorra enlatado
168877|Arroz blanco crudo|seco
168878|Arroz blanco cocido|
169703|Arroz integral crudo|seco
169704|Arroz integral cocido|
169707|Arroz parbolizado crudo|precocido seco
169708|Arroz parbolizado cocido|precocido
168881|Arroz de grano corto crudo|sushi
168882|Arroz de grano corto cocido|sushi
169726|Arroz silvestre crudo|
168897|Arroz silvestre cocido|
169736|Pasta cruda|espagueti macarrón fideos seca
169737|Pasta cocida|espagueti macarrón fideos
169738|Pasta integral cruda|seca espagueti
168910|Pasta integral cocida|espagueti
169727|Pasta fresca cruda|
169728|Pasta fresca cocida|
169731|Fideos al huevo crudos|tallarines
169732|Fideos al huevo cocidos|tallarines
169742|Fideos de arroz crudos|
168914|Fideos de arroz cocidos|
168899|Pasta de maíz sin gluten cruda|
168900|Pasta de maíz sin gluten cocida|
171177|Ramen instantáneo seco|sopa maruchan fideos
173904|Avena en hojuelas cruda|copos
2346397|Avena cortada cruda|steel cut
171662|Avena instantánea preparada con agua|cocida
168873|Salvado de avena cocido|
168872|Salvado de avena crudo|
169722|Salvado de trigo|
168874|Quinua cruda|quinoa
168917|Quinua cocida|quinoa
170284|Cebada perlada cruda|
170285|Cebada perlada cocida|
170688|Trigo bulgur crudo|burgol
170287|Trigo bulgur cocido|tabule
169699|Cuscús crudo|
169700|Cuscús cocido|
170683|Amaranto cocido|
169717|Perlas de tapioca secas|almidón de yuca sagú
169698|Fécula de maíz|maicena almidón
168894|Harina de trigo|blanca
168893|Harina de trigo integral|
168922|Harina de maíz blanca precocida|harina para arepas amarilla masarepa sémola
169697|Harina de maíz amarillo integral|
169694|Harina de maíz nixtamalizado|masa harina
168898|Harina de arroz integral|
2261420|Harina de almendras|
2515382|Harina de coco|
174288|Harina de garbanzo|
172444|Harina de soya|soja
169715|Sémola de trigo|
171646|Granola casera|
173896|Germen de trigo tostado|
173912|Arroz inflado|cereal
172973|Cereal de maíz inflado con chocolate|hojuelas
169039|Cereal de avena azucarado con masmelos|
`,
  legumbres: `
173744|Fríjol rojo crudo|frijoles cargamanto seco
175194|Fríjol rojo cocido|frijoles cargamanto
173734|Fríjol negro crudo|frijoles caraota seco
173735|Fríjol negro cocido|frijoles caraota
175202|Fríjol blanco crudo|frijoles seco
175203|Fríjol blanco cocido|frijoles
175199|Fríjol pinto crudo|frijoles bolo seco
175200|Fríjol pinto cocido|frijoles bolo
175189|Fríjol cargamanto crudo|frijoles arándano cranberry seco
173736|Fríjol cargamanto cocido|frijoles arándano
173751|Fríjol amarillo crudo|canario seco
173752|Fríjol amarillo cocido|canario
173758|Fríjol cabecita negra crudo|caupí carita seco
173759|Fríjol cabecita negra cocido|caupí carita
174252|Fríjol de Lima crudo|habas pallar seco
174253|Fríjol de Lima cocido|pallar
172420|Lentejas crudas|secas
172421|Lentejas cocidas|
174284|Lentejas rojas crudas|secas
173756|Garbanzos crudos|secos
173757|Garbanzos cocidos|
172428|Arveja seca cruda|partida alverja
172429|Arveja seca cocida|partida alverja
175205|Habas secas crudas|
173753|Habas secas cocidas|
172436|Guandú crudo|gandul seco
172437|Guandú cocido|gandul
174270|Soya en grano cruda|soja
174271|Soya en grano cocida|soja
172441|Soya tostada|soja
173741|Fríjol rojo enlatado|frijoles
2644285|Fríjol negro enlatado escurrido|frijoles
174286|Fríjol pinto enlatado escurrido|frijoles
175182|Fríjoles en salsa enlatados|baked beans
175185|Fríjoles con cerdo enlatados|baked beans
172465|Fríjoles refritos descremados enlatados|
172438|Fríjoles refritos enlatados|
172466|Fríjoles rojos volteados enlatados|refritos
173800|Garbanzos enlatados escurridos|
173754|Habas enlatadas|
173760|Fríjol cabecita negra enlatado|
175207|Chili con fríjoles enlatado|
172475|Tofu firme|queso de soya
172476|Tofu regular|queso de soya
172449|Tofu suave|sedoso queso de soya
172451|Tofu frito|queso de soya
174272|Tempeh|soya fermentada
172467|Tempeh cocido|
172442|Miso|pasta de soya
168411|Edamame cocido|soya verde
167719|Carne vegetal apanada|proteína de soya pollo vegano
174269|Salchicha vegetal|vegana
169067|Albóndigas vegetales|veganas
174287|Carne vegetal para hamburguesa|soya vegana
172455|Falafel casero|
`,
  tuberculos: `
170028|Papa cruda|pastusa sabanera
170440|Papa cocida sin cáscara|hervida sancochada
170438|Papa cocida con cáscara pelada después|hervida salada
170093|Papa al horno con cáscara|asada
170033|Papa al horno sin cáscara|asada
2346403|Papa amarilla cruda|gold
2346402|Papa roja cruda|
170435|Papa roja al horno|
170441|Papa al microondas sin cáscara|
170493|Puré de papa con leche|
168555|Puré de papa con leche y mantequilla|
170698|Papas a la francesa|fritas
170036|Papa rallada dorada casera (hash brown)|
170444|Papa enlatada escurrida|
168482|Batata cruda|camote boniato
168483|Batata al horno|camote asada
168484|Batata cocida|camote hervida
169985|Yuca cruda|mandioca casava
170071|Ñame crudo|
170072|Ñame cocido|
169308|Malanga taro crudo|colocasia papa china
168486|Malanga taro cocido|colocasia papa china
169401|Yautía cruda|malanga blanca
170074|Jícama cocida|
170073|Jícama cruda|
168215|Plátano verde crudo|hartón
168216|Plátano verde cocido|hervido sancochado
168199|Plátano verde frito (patacón)|tostón patacones
169130|Plátano maduro crudo|hartón amarillo
169131|Plátano maduro asado|horneado
168200|Plátano maduro frito|tajadas maduritos
`,
  verduras: `
170457|Tomate|chonto rojo jitomate|@tomate
170050|Tomate cocido|
170096|Tomate amarillo|
170456|Tomate verde|
170051|Tomate enlatado|pelado
170501|Tomate triturado enlatado|
168567|Tomate seco|
169384|Tomate seco en aceite|
168566|Tomatillo|
170000|Cebolla cabezona|blanca cruda|@cebolla
170001|Cebolla cabezona cocida|
790577|Cebolla roja|morada
170005|Cebolla larga|junca cebollín verde
170499|Cebolla chalote|echalote ocañera
169230|Ajo|diente
169231|Jengibre fresco|
169997|Cilantro|culantro coriandro
170416|Perejil|
169994|Cebollín|ciboulette
172232|Albahaca fresca|
173474|Menta fresca|
173475|Hierbabuena|yerbabuena
173473|Romero fresco|
173470|Tomillo fresco|
170393|Zanahoria cruda||@zanahoria
170394|Zanahoria cocida|
170396|Zanahoria enlatada|
169247|Lechuga romana|
169248|Lechuga batavia|iceberg americana
169249|Lechuga crespa|verde
168431|Lechuga morada|roja
168429|Lechuga mantequilla|
169387|Rúgula|arúgula
168462|Espinaca cruda|
168463|Espinaca cocida|
168421|Col rizada cruda (kale)|
169238|Col rizada cocida (kale)|
169991|Acelga cruda|
170401|Acelga cocida|
170068|Berros|
170375|Hojas de remolacha crudas|
169975|Repollo crudo|col|
169976|Repollo cocido|col
169977|Repollo morado crudo|col lombarda
169978|Repollo morado cocido|col
170390|Col china bok choy cruda|pak choi
170391|Col china bok choy cocida|pak choi
170383|Repollitas de Bruselas crudas|coles
169971|Repollitas de Bruselas cocidas|coles
170379|Brócoli crudo|brécol
169967|Brócoli cocido|
169969|Brócoli congelado cocido|
169986|Coliflor cruda|
170397|Coliflor cocida|
169988|Apio|celery|1 tallo~medium
168409|Pepino cohombro con cáscara|
169225|Pepino cohombro pelado|
169228|Berenjena cruda||@berenjena
169229|Berenjena cocida|
169291|Calabacín crudo|zucchini zuchini
169292|Calabacín cocido|zucchini
168448|Ahuyama cruda|auyama zapallo calabaza
168449|Ahuyama cocida|auyama zapallo calabaza
169295|Calabaza butternut cruda|
169296|Calabaza butternut horneada|
170402|Guatila cruda|cidra papa chayote
170403|Guatila cocida|cidra papa chayote
170427|Pimentón verde crudo|pimiento morrón ají|@pimentón
170428|Pimentón verde cocido|pimiento
170108|Pimentón rojo crudo|pimiento morrón|@pimentón
170110|Pimentón rojo cocido|pimiento
169383|Pimentón amarillo crudo|pimiento morrón
168559|Pimiento morrón enlatado|
168576|Ají jalapeño|chile
169395|Ají serrano|chile
170497|Ají verde picante|chile
170106|Ají rojo picante|chile
170080|Jalapeño en vinagre|chile encurtido
169961|Habichuela cruda|ejote judía verde
169141|Habichuela cocida|ejote judía verde
169143|Habichuela enlatada|
170419|Arveja verde cruda|alverja guisante
170420|Arveja verde cocida|alverja guisante
170017|Arveja verde congelada cocida|alverja guisante
170013|Arveja enlatada|alverja guisante
170010|Arveja china (vaina)|tirabeque snow pea
170011|Arveja china cocida|tirabeque
170018|Arveja con zanahoria congelada cocida|
169998|Mazorca cruda|choclo maíz tierno elote
169999|Mazorca cocida|choclo maíz tierno elote
169214|Maíz tierno enlatado|choclo enlatado
169215|Maíz tierno en crema enlatado|
170472|Verduras mixtas congeladas cocidas|
170065|Verduras mixtas enlatadas|
169145|Remolacha cruda|betabel
169146|Remolacha cocida|
169966|Remolacha enlatada|
169276|Rábano|
168451|Rábano blanco (daikon)|
170465|Nabo crudo|
170058|Nabo cocido|
168389|Espárragos crudos|
168390|Espárragos cocidos|
169207|Espárragos enlatados|
169205|Alcachofa cruda||@alcachofa
168386|Alcachofa cocida||@alcachofa
169251|Champiñones crudos|hongos setas
169252|Champiñones cocidos|hongos setas
169254|Champiñones enlatados|
169253|Champiñones salteados|
168434|Champiñones café (cremini)|
169255|Portobello crudo|hongo
169243|Portobello asado|hongo
169242|Shiitake crudo|seta
168580|Orellanas|setas ostra
169246|Puerro crudo|ajoporro
168426|Puerro cocido|ajoporro
169385|Hinojo crudo|
169260|Ocra cruda|quimbombó molondrón
169261|Ocra cocida|quimbombó
169957|Germinados de fríjol mungo|raíces chinas brotes
168384|Germinados de alfalfa|brotes
168569|Palmitos enlatados|
169279|Chucrut|repollo fermentado sauerkraut
170392|Kimchi|repollo fermentado
169274|Verdolaga|
169270|Flor de calabaza|
170495|Espirulina seca|alga
168458|Alga nori cruda|laver
`,
  carnes: `
171077|Pechuga de pollo cruda|pollo blanca sin piel|1 pechuga=170
171477|Pechuga de pollo asada|horno cocida sin piel|1 pechuga~breast
171534|Pechuga de pollo a la plancha|asada parrilla
171140|Pechuga de pollo estofada|guisada
171478|Pechuga de pollo hervida|cocida en agua desmechada
171078|Pechuga de pollo frita sin apanar|
171474|Pechuga de pollo con piel cruda|
171075|Pechuga de pollo con piel asada|horno|1 pechuga~breast
171476|Pechuga de pollo con piel frita enharinada||1 pechuga~breast
171475|Pechuga de pollo apanada frita|milanesa con piel|1 pechuga~breast
2646171|Contramuslo de pollo sin piel crudo|muslo encuentro|1 contramuslo=115
172388|Contramuslo de pollo sin piel asado|muslo encuentro|1 contramuslo~thigh
172389|Contramuslo de pollo sin piel hervido|muslo guisado|1 contramuslo~thigh
172387|Contramuslo de pollo sin piel frito|muslo|1 contramuslo~thigh
172385|Contramuslo de pollo con piel crudo|muslo|1 contramuslo~thigh
173625|Contramuslo de pollo con piel asado|muslo|1 contramuslo~thigh
172373|Pierna de pollo con piel cruda|muslo perniles|1 pierna~drumstick
173612|Pierna de pollo con piel asada|muslo|1 pierna~drumstick
173613|Pierna de pollo con piel hervida|muslo sudado|1 pierna~drumstick
172375|Pierna de pollo sin piel frita|muslo|1 pierna~drumstick
172377|Pierna de pollo sin piel hervida|muslo|1 pierna~drumstick
172378|Pernil de pollo entero con piel crudo|cuarto trasero|1 pernil~leg
173617|Pernil de pollo entero con piel asado|cuarto trasero|1 pernil~leg
172380|Pernil de pollo sin piel asado|cuarto trasero|1 pernil~leg
172381|Pernil de pollo sin piel hervido|cuarto trasero|1 pernil~leg
172390|Alitas de pollo con piel crudas|
173630|Alitas de pollo asadas con piel||1 ala~wing
173629|Alitas de pollo fritas enharinadas||1 ala~wing
173628|Alitas de pollo apanadas fritas||1 ala~wing
171508|Alitas de pollo BBQ||1 ala~piece
171447|Pollo entero con piel crudo|
171450|Pollo asado con piel|horno
171449|Pollo frito enharinado con piel|
171054|Pollo asado sin piel|
171053|Pollo frito sin piel|
171451|Pollo hervido sin piel|sudado desmechado
171123|Pollo rostizado, pechuga con piel|asadero broaster
171522|Pollo rostizado, contramuslo con piel|asadero
171521|Pollo rostizado, pierna con piel|asadero
171116|Pollo molido crudo|
171117|Pollo molido cocido|
171455|Menudencias de pollo cocidas|
171456|Molleja de pollo cruda|
171457|Molleja de pollo cocida|
171059|Corazón de pollo cocido|
171060|Hígado de pollo crudo|
171061|Hígado de pollo cocido|
171119|Patas de pollo cocidas|
171454|Piel de pollo frita|
171110|Pollo enlatado|
171513|Carne de pollo apanada congelada|hamburguesa|1 unidad~patty
171514|Deditos de pollo apanados|tenders nuggets|1 dedito~piece
171098|Pechuga de pavo cruda|
171496|Pechuga de pavo asada|horno
171480|Pavo crudo sin piel|
171481|Pavo asado sin piel|
171479|Pavo asado con piel|
172850|Pavo molido crudo (93 % magro)|
172851|Pavo molido cocido (93 % magro)|
171530|Pierna de pavo asada|
172409|Pato asado con piel|
172411|Pato asado sin piel|
172401|Gallina cocida con piel|
172403|Gallina cocida sin piel|sancocho
171790|Carne molida de res 95 % magra cruda|
171791|Carne molida de res 95 % magra cocida|
174030|Carne molida de res 90 % magra cruda|magra
174031|Carne molida de res 90 % magra cocida|magra
171796|Carne molida de res 85 % magra cruda|
174032|Carne molida de res 85 % magra cocida|
174036|Carne molida de res 80 % magra cruda|corriente
171797|Carne molida de res 80 % magra cocida|corriente
168652|Carne molida de res 70 % magra cruda|grasosa
168651|Carne molida de res 70 % magra cocida|grasosa
173989|Lomo fino de res crudo|solomillo solomito
170238|Lomo fino de res asado|solomillo solomito parrilla
170642|Lomo fino de res asado sin grasa|solomillo magro
171751|Chata de res cruda|lomo de chata striploin
170240|Chata de res asada|lomo de chata bistec
174003|Chata de res magra cruda|
169455|Chata de res magra asada|
173403|Lomo ancho de res crudo|bife ribeye ojo
172165|Lomo ancho de res asado|bife ribeye ojo
172144|Lomo ancho de res magro asado|ribeye
2727574|Cadera de res cruda|sirloin punta
169458|Cadera de res asada|sirloin punta
168635|Cadera de res magra asada|sirloin
168736|Colita de cuadril cruda|tri tip punta de anca
168735|Colita de cuadril asada|tri tip
171746|Muchacho de res crudo|eye of round
170229|Muchacho de res asado|horneado
170634|Muchacho de res magro asado|
173980|Centro de pierna de res crudo|bola top round bistec
168740|Centro de pierna de res asado|bistec a la plancha
170639|Centro de pierna de res estofado|sudado guisado
169471|Centro de pierna de res magro asado|bistec
168711|Bistec de res frito|sartén pierna
168697|Bota de res cruda|bottom round posta
168698|Bota de res estofada|posta negra guisada
169433|Sobrebarriga de res cruda|flank falda
169435|Sobrebarriga de res asada|flank
169434|Sobrebarriga de res cocida|flank estofada sudada
172162|Entraña de res cruda|skirt arrachera
173398|Entraña de res asada|skirt arrachera
172159|Falda de res cruda|skirt
173396|Falda de res asada|skirt
168743|Pecho de res crudo|brisket
169440|Pecho de res cocido|brisket estofado
170827|Costilla de res cruda|short rib
171223|Costilla de res cocida|estofada sancocho
169567|Costilla de res magra cocida|
170814|Aguja de res cruda|chuck paletero
170618|Aguja de res cocida|chuck paletero
171218|Paleta de res cocida|chuck estofada
174021|Paleta de res asada|top blade
168718|Chuletón de res asado|top loin con grasa
168717|T-bone de res crudo|porterhouse
169537|T-bone de res asado|
170200|Carne de res curada cocida (corned beef)|
170602|Carne de res enlatada (corned beef)|
170604|Carne de res seca salada|cecina
167536|Carne seca (jerky)|snack
169451|Hígado de res crudo|
168626|Hígado de res cocido|
168627|Hígado de res frito|
170598|Lengua de res cocida|
170599|Callo de res crudo|mondongo panza
174769|Callo de res cocido|mondongo panza
168625|Corazón de res crudo|
169448|Corazón de res cocido|
175268|Ternera cruda|pierna
173821|Ternera asada|pierna
173819|Ternera apanada frita|milanesa
167902|Carne molida de cerdo cruda|
167903|Carne molida de cerdo cocida|
2646169|Solomito de cerdo crudo|lomito tenderloin
168250|Solomito de cerdo asado|lomito tenderloin
2646168|Lomo de cerdo crudo|
167842|Lomo de cerdo asado|horno
167841|Chuleta de cerdo a la parrilla|asada lomo
167887|Chuleta de cerdo frita|
167840|Chuleta de cerdo estofada|sudada
168253|Chuleta de cerdo magra a la parrilla|
168286|Chuleta de cerdo cruda|
168298|Chuleta de cerdo a la plancha|
168222|Pernil de cerdo crudo|pierna
168223|Pernil de cerdo asado|pierna horno lechona
168225|Pernil de cerdo magro asado|pierna
168299|Costillitas de cerdo crudas|baby back
168300|Costillitas de cerdo asadas|baby back horno
167854|Costilla de cerdo cocida|
169178|Costilla de cerdo asada|
167850|Cabeza de lomo de cerdo estofada|paleta pulled pork
167812|Panceta de cerdo cruda|tocino barriga
168277|Tocineta cruda|tocino bacon
167914|Tocineta al horno|bacon frita|1 tajada~slice
168322|Tocineta frita|bacon sartén|1 tajada~slice
168383|Tocineta canadiense frita|lomo ahumado
168290|Patas de cerdo cocidas|manitas
168276|Lengua de cerdo cocida|
167863|Hígado de cerdo cocido|
167856|Chunchullo de cerdo cocido|chinchulín intestino
172521|Conejo crudo|
172522|Conejo asado|
174346|Conejo guisado|
173862|Salchicha de res|perro caliente|1 salchicha~(hot dog)
172964|Salchicha de cerdo|perro caliente|1 salchicha~(hot dog)
171624|Salchicha de pollo|perro caliente|1 salchicha~(hot dog)
171625|Salchicha de pavo|perro caliente|1 salchicha~(hot dog)
172968|Salchicha tradicional mixta|perro caliente frankfurt|1 salchicha~(hot dog)
174615|Salchicha cocida|perro caliente|1 salchicha~(hot dog)
172942|Salchicha tipo Viena enlatada|
174584|Salchicha ahumada de cerdo|salchichón parrillera
174585|Salchicha ahumada de cerdo y res|parrillera
172954|Salchicha polaca ahumada|kielbasa
174600|Salchicha de pavo cruda para desayuno|
171631|Salchicha italiana cruda|
174586|Salchicha italiana frita|
173859|Chorizo crudo|de cerdo
746781|Chorizo frito|cocido asado de cerdo
171618|Morcilla|rellena sangre
172012|Mortadela de res|bologna
172013|Mortadela de res y cerdo|bologna
173857|Mortadela de pavo|bologna
172936|Salami de res y cerdo cocido|salchichón cervecero
172937|Salami de pavo|salchichón
172938|Salami seco de cerdo|
174575|Peperoni|pepperoni
173864|Jamón de cerdo|tajado sandwich
173863|Jamón de cerdo bajo en grasa|light
168092|Jamón de pavo|
174611|Jamón ahumado con miel|
167872|Jamón de cerdo asado|horneado
172941|Pechuga de pavo en tajadas|fiambre
172963|Pechuga de pollo en tajadas|fiambre jamón de pollo
170204|Pastrami de res|
171626|Jamón picado enlatado|
172951|Carne de cerdo enlatada tipo spam|fiambre
173870|Salchicha de hígado (liverwurst)|
172930|Paté de hígado|
172928|Paté de hígado de pollo|
`,
  pescado: `
175176|Tilapia cruda|mojarra
175177|Tilapia cocida|mojarra asada horno plancha
175167|Salmón de criadero crudo|
175168|Salmón de criadero cocido|asado plancha
173686|Salmón salvaje crudo|
171998|Salmón salvaje cocido|asado
171985|Salmón ahumado|lox
173717|Trucha cruda|arcoíris de criadero
173718|Trucha cocida|arcoíris asada plancha
175165|Bagre crudo|catfish
175166|Bagre cocido|catfish asado
174187|Bagre apanado frito|catfish
171955|Bacalao crudo|cod
171956|Bacalao cocido|cod asado
174190|Bacalao seco salado|
171959|Mahi mahi crudo|dorado perico
171992|Mahi mahi cocido|dorado perico asado
173698|Pargo crudo|rojo
173699|Pargo cocido|rojo asado
173694|Róbalo o lubina cocida|sea bass corvina
175142|Róbalo o lubina cruda|sea bass corvina
171962|Mero crudo|
171963|Mero cocido|
174196|Lenguado crudo|
174197|Lenguado cocido|filete blanco
173713|Merluza cruda|whiting
175161|Merluza cocida|whiting
173703|Pez espada crudo|
173704|Pez espada cocido|
175159|Atún fresco crudo|aleta amarilla
172006|Atún fresco cocido|sellado
173706|Atún rojo crudo|bluefin sashimi
175119|Caballa cruda|macarela
175120|Caballa cocida|macarela
175122|Sierra cruda|king mackerel carite
174236|Sierra cocida|carite
173683|Pámpano cocido|palometa
173702|Surimi|palitos de cangrejo
174195|Palitos de pescado apanados|
175160|Ensalada de atún|
173709|Atún en agua enlatado|lata
173708|Atún en aceite enlatado|lata
175158|Atún blanco en agua enlatado|albacora lata
175157|Atún blanco en aceite enlatado|albacora lata
175139|Sardinas en aceite enlatadas|
175140|Sardinas en salsa de tomate enlatadas|
174183|Anchoas en aceite|
175175|Salmón rosado enlatado|
173693|Salmón rojo enlatado|
175121|Macarela enlatada|caballa jurel
175179|Camarones crudos|langostinos gambas
175180|Camarones cocidos|langostinos gambas
171970|Camarones apanados fritos|langostinos
171972|Camarones enlatados|
174208|Langosta cruda|
174209|Langosta cocida|
174204|Jaiba cruda|cangrejo azul
174205|Jaiba cocida|cangrejo azul
171966|Jaiba enlatada|cangrejo
171967|Tortitas de cangrejo|
174214|Almejas crudas|chipichipi
171975|Almejas cocidas|chipichipi
171976|Almejas enlatadas|
171974|Almejas apanadas fritas|
174216|Mejillones crudos|
174217|Mejillones cocidos|
174223|Calamar crudo|
171982|Calamar frito|
174218|Pulpo crudo|
174249|Pulpo cocido|
174219|Ostras crudas|
174250|Ostras cocidas|
174220|Vieiras crudas|callo de hacha
167742|Vieiras cocidas al vapor|
173720|Caracol pala cocido|conch
174188|Caviar|huevas
`,
  rapida: `
170693|Hamburguesa sencilla||@hamburguesa
170694|Hamburguesa sencilla con salsas||@hamburguesa
170710|Hamburguesa grande con salsas||@hamburguesa
173317|Hamburguesa grande con vegetales y mayonesa||@hamburguesa
172080|Hamburguesa doble con vegetales y mayonesa||@hamburguesa
170690|Hamburguesa con queso sencilla||@hamburguesa
170692|Hamburguesa con queso y vegetales||@hamburguesa
172081|Hamburguesa grande con queso completa||@hamburguesa
173319|Hamburguesa doble con queso||@hamburguesa
170318|Sándwich de pollo apanado|hamburguesa de pollo crispy
170368|Sándwich de pollo a la parrilla|hamburguesa de pollo
170296|Sándwich de pescado con salsa tártara|
170695|Sándwich de roast beef|
170707|Sándwich tipo sub de jamón|submarino subway
170706|Sándwich tipo sub de pavo|submarino subway
170309|Sándwich tipo sub de pollo|submarino subway
170696|Sándwich tipo sub de carnes frías|submarino
170709|Sándwich tipo sub de albóndigas|submarino
170313|Sándwich de tocineta, lechuga y tomate|BLT
170753|Club sándwich de pollo apanado|
170752|Club sándwich de pollo a la parrilla|
170785|Wrap de pollo apanado|
170786|Wrap de pollo a la parrilla|
170697|Aros de cebolla|
170699|Puré de papa de restaurante de comida rápida|
170300|Ensalada de col (coleslaw)|repollo
170756|Pollo apanado, pechuga|broaster frito|@pechuga
170359|Pollo apanado, contramuslo|broaster frito muslo
170757|Pollo apanado, pierna|broaster frito
170360|Pollo apanado, ala|broaster alitas
170356|Pollo apanado sin piel, pechuga|broaster
173321|Tiras de pollo apanadas|tenders
170718|Trozos de pollo apanados|nuggets
170295|Sándwich de pollo con pepinillos|
170292|Nachos con queso, fríjol y carne|
170291|Nachos con queso|
170689|Taco de carne en concha crocante||1 taco~taco
170763|Taco de carne en tortilla blanda||1 taco~taco
170764|Taco de pollo en tortilla blanda||1 taco~taco
172038|Burrito de fríjol de comida rápida|
172039|Burrito de fríjol y queso de comida rápida|
173277|Burrito de fríjol y carne de comida rápida|
170787|Burrito de desayuno con huevo y salchicha|
170765|Quesadilla de pollo de comida rápida|
173292|Pizza de queso, masa normal|cadena|1 porción~slice
173294|Pizza de queso, masa delgada|cadena|1 porción~slice
173293|Pizza de queso, masa gruesa|cadena|1 porción~slice
170773|Pizza de queso con borde relleno|cadena|1 porción~slice
173295|Pizza de peperoni, masa normal|pepperoni|1 porción~slice
170762|Pizza de peperoni, masa delgada|pepperoni|1 porción~slice
173296|Pizza de peperoni, masa gruesa|pepperoni|1 porción~slice
170367|Pizza de salchicha, masa normal||1 porción~slice
172055|Pizza de carnes y vegetales|suprema|1 porción~slice
170317|Pizza de queso congelada horneada||1 porción~slice|
172096|Pizza de peperoni congelada horneada|pepperoni|1 porción~slice
170715|Pizza de carne y vegetales congelada horneada||1 porción~slice
170721|Papas fritas McDonald's|francesa
170717|Hamburguesa McDonald's|
170320|Hamburguesa con queso McDonald's|cheeseburger
172065|Doble hamburguesa con queso McDonald's|
173305|McPollo McDonald's|McChicken
173297|McNuggets McDonald's|nuggets
173307|McMuffin de huevo McDonald's|desayuno
173298|Hash brown McDonald's|papa
172061|Cono de vainilla McDonald's|helado
173302|Sundae de chocolate McDonald's|helado
173276|Sundae con salsa de chocolate|helado
173274|Cono de helado suave de vainilla|
170775|Batido de fresa y banano de comida rápida|smoothie
175102|Malteada de fresa|shake batido
173226|Malteada de vainilla|shake batido
170883|Malteada de chocolate|shake batido
172033|Muffin inglés con huevo, queso y jamón|
173270|Croissant con huevo, queso y jamón|cruasán
173345|Salchicha apanada en palo|corn dog
167667|Rollito primavera|lumpia egg roll
169015|Deditos de queso mozzarella apanados|
169677|Papas de paquete|fritas chips
169683|Papas de paquete reducidas en grasa|light chips
167962|Papas de paquete sabor BBQ|chips
167963|Papas de paquete sabor crema y cebolla|chips
168854|Papas fosforito|palitos
173142|Platanitos de paquete con sal|chips de plátano
173152|Chips de yuca|paquete
168865|Chips de taro|malanga
174796|Chips de verduras|
174783|Chips de batata sin sal|camote
167558|Totopos de maíz|tortilla chips nachos
167559|Totopos sabor queso|doritos tortilla chips
167537|Chips de maíz|fritos
167949|Pasabocas de maíz con sabor a queso|cheetos chizitos
168860|Pasabocas de maíz con queso horneados|light chitos
167961|Chicharrón de paquete|piel de cerdo pasabocas
167959|Crispetas sin aceite|palomitas maíz pira
169861|Crispetas con aceite|palomitas maíz pira
174785|Crispetas de microondas con mantequilla|palomitas
173131|Crispetas de microondas light|palomitas
167552|Crispetas con caramelo|palomitas dulces
167960|Crispetas con queso|palomitas
167555|Pretzels|
169064|Pretzels blandos|
170250|Galletas de arroz integral inflado|tortitas rice cake
168857|Tortitas de maíz inflado|
168856|Palitos de ajonjolí|
167954|Barra de granola blanda|cereal
167542|Barra de granola crocante|cereal
169674|Barra de granola con chips de chocolate|cereal
167547|Barra de granola cubierta de chocolate con maní|
167955|Barra de granola con mantequilla de maní|
173149|Barra alta en fibra de avena y chocolate|
174650|Barra de cereal con leche|
169673|Barra de arroz crocante|cereal
`,
  platos: `
168064|Arroz con fríjoles negros|moros y cristianos
168065|Arroz con fríjoles rojos|calentado paisa sencillo
168066|Arroz con guandú|
167659|Arroz con pollo de restaurante|
168067|Tamal de cerdo de restaurante|
167664|Envuelto de maíz tipo tamal|bollo
167660|Empanada de carne al horno latina|
168068|Sopa de fríjol negro|
168069|Sopa de callos de restaurante|mondongo
168063|Arroz con leche de restaurante|
168071|Buñuelos de masa fritos latinos|
167661|Pupusa de fríjol|
167662|Pupusa de queso|
167663|Pupusa de cerdo|
167665|Arroz a la mexicana|rojo
167666|Fríjoles refritos de restaurante|
169035|Quesadilla de queso|
169855|Enchilada de queso|
167658|Taco blando de carne molida|
167668|Arroz frito chino sin carne|chaufa
167675|Pollo General Tso|chino
167676|Pollo kung pao|chino
167679|Pollo a la naranja chino|
168081|Pollo agridulce chino|
168082|Cerdo agridulce chino|
167678|Pollo con verduras chino|
168083|Chow mein de pollo|
167677|Lo mein de verduras|
174807|Sopa china de huevo|
174808|Sopa agripicante china|
171821|Sopa wantán|
169850|Lasaña de carne|
167680|Espagueti a la boloñesa|
169029|Espagueti con albóndigas|
169033|Espagueti en salsa de tomate|napolitana pomodoro
169038|Ravioli de queso con salsa marinara|
168062|Pollo a la parmesana|
169839|Macarrones con queso|
169846|Pescado apanado frito de restaurante|
169016|Sirloin de res de restaurante|
169026|Ensalada de repollo cremosa|coleslaw
173343|Ensalada de papa con huevo|
169269|Ensalada de papa casera|
`,
  suplementos: `
173180|Proteína de suero en polvo (whey)|concentrado suplemento|1 medida~cup
173181|Proteína de soya en polvo|soja vegana suplemento|1 medida~scoop
174276|Aislado de proteína de soya|soja suplemento
173577|Aceite de hígado de bacalao|omega 3
174181|Batido alto en proteína en polvo|reemplazo de comida
172204|Albúmina de huevo en polvo|clara deshidratada proteína
174267|Mantequilla de maní en polvo desgrasada|harina de maní PB
170892|Bebida nutricional para diabéticos|suplemento líquido
171939|Suplemento nutricional líquido sabor maní|batido
171873|Bebida de chocolate fortificada lista|suplemento
`,
};

// ingredientes: id de la tabla y gramos. peso: gramos ya servidos (incluye el agua que queda).
// Cada receta es un cálculo propio; los gramos son una preparación típica, no una medición.
// id|nombre|grupo|otros|peso final|porción|gramos de la porción|ingredientes
const RECETAS = `
hogao|Hogao|salsas|guiso criollo sofrito|170|1 cucharada|20|tomate 150, cebolla-larga 60, ajo 3, aceite-de-soya 12, sal 2
guacamole|Guacamole|salsas|aguacate|282|1 cucharada|30|aguacate-hass 200, tomate 40, cebolla-cabezona 25, cilantro 5, jugo-de-limon-tahiti 10, sal 2
aji-casero|Ají casero|salsas|picante|100|1 cucharada|15|cebolla-larga 30, cilantro 15, aji-rojo-picante 15, vinagre-blanco 15, sal 2
salsa-rosada|Salsa rosada|salsas|salsa golf|100|1 cucharada|15|mayonesa 60, salsa-de-tomate-ketchup 40
salsa-de-ajo|Salsa de ajo|salsas|tartara ajo|100|1 cucharada|15|mayonesa 90, ajo 5, jugo-de-limon-tahiti 5
chimichurri|Chimichurri|salsas|argentino|100|1 cucharada|15|perejil 30, ajo 5, aceite-de-oliva 40, vinagre-blanco 20, sal 1.5
arroz-blanco-con-aceite|Arroz blanco casero (con aceite y sal)|granos|colombiano seco|1000|1 taza|160|arroz-blanco-cocido 970, aceite-de-soya 25, sal 8
arroz-con-coco|Arroz con coco|granos|titote costeño|900|1 taza|170|arroz-blanco-crudo 300, leche-de-coco-enlatada 250, azucar-blanca 20, uvas-pasas 20, sal 6
yuca-cocida|Yuca cocida|tuberculos|mandioca sancochada|1000|1 trozo|100|yuca-cruda 1000, sal 6
yuca-frita|Yuca frita|tuberculos|mandioca|750|1 porción|120|yuca-cruda 1000, aceite-de-soya 80, sal 8
platano-maduro-cocido|Plátano maduro cocido|tuberculos|sancochado|1000|1 unidad|200|platano-maduro-crudo 1000
platano-verde-asado|Plátano verde asado|tuberculos|horno parrilla|800|1 unidad|180|platano-verde-crudo 1000
chicharron|Chicharrón carnudo frito|carnes|cerdo tocino panceta|100|1 trozo|50|panceta-de-cerdo-cruda 200, manteca-de-cerdo -50, sal 1.5
arepa-blanca|Arepa blanca de maíz|panes|harina precocida asada|1000|1 arepa mediana|80|harina-de-maiz-blanca-precocida 480, sal 6
arepa-amarilla|Arepa amarilla de maíz|panes|asada|1000|1 arepa mediana|80|harina-de-maiz-amarillo-integral 480, sal 6
arepa-paisa-sin-sal|Arepa paisa sin sal|panes|antioqueña redonda telas|1000|1 arepa mediana|60|harina-de-maiz-blanca-precocida 480
arepa-con-queso-y-mantequilla|Arepa con mantequilla y queso|panes|campesino|118|1 arepa|118|arepa-blanca 80, mantequilla-con-sal 8, queso-fresco 30
arepa-de-queso|Arepa de queso|panes|rellena quesito|900|1 arepa mediana|100|harina-de-maiz-blanca-precocida 300, queso-fresco 300, mantequilla-con-sal 30, azucar-blanca 20, sal 5
arepa-boyacense|Arepa boyacense|panes|queso dulce|700|1 arepa mediana|90|harina-de-maiz-blanca-precocida 250, queso-fresco 200, mantequilla-con-sal 40, azucar-blanca 50, leche-entera 100
arepa-de-choclo|Arepa de choclo|panes|maíz tierno chocolo|800|1 arepa mediana|100|mazorca-cruda 700, harina-de-maiz-blanca-precocida 100, azucar-blanca 50, mantequilla-con-sal 40, leche-entera 50, sal 5
arepa-de-choclo-con-queso|Arepa de choclo con queso|panes|chocolo quesito|140|1 arepa|140|arepa-de-choclo 100, queso-fresco 40
arepa-santandereana|Arepa santandereana|panes|yuca chicharrón|100|1 arepa mediana|90|harina-de-maiz-amarillo-integral 30, yuca-cruda 30, chicharron 20, sal 1
arepa-de-huevo|Arepa de huevo|platos|arepaehuevo costeña frita|135|1 arepa|135|harina-de-maiz-blanca-precocida 45, huevo-crudo 50, aceite-de-soya 15, azucar-blanca 1, sal 1
arepa-rellena-de-carne|Arepa rellena de carne|platos|res|170|1 arepa|170|arepa-blanca 90, centro-de-pierna-de-res-estofado 60, hogao 20
arepa-rellena-de-pollo|Arepa rellena de pollo|platos|desmechado|170|1 arepa|170|arepa-blanca 90, pechuga-de-pollo-hervida 60, hogao 20
arepa-reina-pepiada|Arepa reina pepiada|platos|venezolana pollo aguacate|185|1 arepa|185|arepa-blanca 90, pechuga-de-pollo-hervida 50, aguacate-hass 35, mayonesa 12, sal 0.5
cachapa-con-queso|Cachapa con queso|platos|venezolana maíz|200|1 cachapa|200|mazorca-cruda 150, harina-de-maiz-blanca-precocida 10, azucar-blanca 5, leche-entera 20, mantequilla-con-sal 5, sal 1, queso-mozzarella-entero 50
pandebono|Pandebono|panes|pan de bono valluno|90|1 pandebono|50|perlas-de-tapioca-secas 28, harina-de-maiz-blanca-precocida 10, queso-fresco 50, huevo-crudo 10, azucar-blanca 3, leche-entera 8
pan-de-yuca|Pan de yuca|panes|pandeyuca almidón|90|1 unidad|45|perlas-de-tapioca-secas 35, queso-fresco 50, huevo-crudo 12, mantequilla-con-sal 6
almojabana|Almojábana|panes|cuajada|90|1 almojábana|60|harina-de-maiz-blanca-precocida 20, queso-fresco 55, huevo-crudo 12, mantequilla-con-sal 5, azucar-blanca 4, leche-entera 6
bunuelo|Buñuelo colombiano|panes|frito queso navidad|100|1 buñuelo|50|queso-fresco 50, fecula-de-maiz 20, huevo-crudo 12, azucar-blanca 6, leche-entera 10, aceite-de-soya 12, sal 0.3
roscon-con-arequipe|Roscón con arequipe|panes|pan dulce|113|1 roscón|90|pan-dulce 80, arequipe 30, azucar-blanca 3
pancakes-de-avena-y-banano|Pancakes de avena y banano|panes|fitness|160|1 porción|160|avena-en-hojuelas-cruda 40, banano 100, huevo-crudo 50
empanada-de-carne|Empanada colombiana de carne|platos|frita res papa|90|1 empanada|70|harina-de-maiz-amarillo-integral 30, papa-cocida-sin-cascara 25, carne-molida-de-res-85-magra-cocida 15, hogao 10, aceite-de-soya 10, sal 0.8
empanada-de-pollo|Empanada colombiana de pollo|platos|frita|90|1 empanada|70|harina-de-maiz-amarillo-integral 30, papa-cocida-sin-cascara 25, pechuga-de-pollo-hervida 15, hogao 10, aceite-de-soya 10, sal 0.8
empanada-de-papa|Empanada de papa y arroz|platos|frita|92|1 empanada|70|harina-de-maiz-amarillo-integral 30, papa-cocida-sin-cascara 40, arroz-blanco-cocido 10, hogao 10, aceite-de-soya 10, sal 0.8
empanada-de-queso|Empanada de queso|platos|frita|80|1 empanada|70|harina-de-maiz-amarillo-integral 32, queso-fresco 30, aceite-de-soya 10, sal 0.5
papa-rellena|Papa rellena|platos|frita carne|190|1 unidad|190|papa-cocida-sin-cascara 100, carne-molida-de-res-85-magra-cocida 30, arroz-blanco-cocido 15, huevo-cocido 10, hogao 15, harina-de-trigo 10, huevo-crudo 8, aceite-de-soya 15, sal 1.5
carimanola|Carimañola|platos|yuca carne costeña|130|1 unidad|100|yuca-cruda 100, carne-molida-de-res-85-magra-cocida 30, hogao 10, aceite-de-soya 10, sal 1
aborrajado|Aborrajado|platos|maduro queso valluno|160|1 unidad|120|platano-maduro-crudo 100, queso-mozzarella-entero 30, harina-de-trigo 15, huevo-crudo 15, leche-entera 10, aceite-de-soya 15
patacon-con-hogao|Patacón con hogao|platos|plátano verde|130|1 porción|130|platano-verde-frito-patacon 100, hogao 30
patacon-con-carne|Patacón con carne desmechada|platos|todo terreno|230|1 porción|230|platano-verde-frito-patacon 100, sobrebarriga-de-res-cocida 80, hogao 30, queso-fresco 20
maduro-con-queso|Plátano maduro asado con queso|platos|bocadillo|175|1 unidad|175|platano-maduro-asado 130, queso-fresco 40, mantequilla-con-sal 5
tequenos|Tequeños|platos|deditos de queso venezolanos|100|1 unidad|30|harina-de-trigo 40, queso-fresco 45, mantequilla-con-sal 6, huevo-crudo 5, aceite-de-soya 12
salchipapa|Salchipapa|rapida|salchicha papas fritas|255|1 porción|255|papas-a-la-francesa 150, salchicha-cocida 80, salsa-de-tomate-ketchup 15, mayonesa 10
perro-caliente-colombiano|Perro caliente colombiano|rapida|hot dog con papita|185|1 perro|185|pan-para-hamburguesa-o-perro 55, salchicha-cocida 50, cebolla-cabezona 15, papas-de-paquete 15, queso-mozzarella-entero 20, salsa-de-tomate-ketchup 15, mayonesa 10, mostaza 5
hamburguesa-casera|Hamburguesa casera de res|rapida|carne queso|260|1 hamburguesa|260|pan-para-hamburguesa-o-perro 55, carne-molida-de-res-80-magra-cocida 110, queso-cheddar 20, tomate 30, lechuga-batavia 15, cebolla-cabezona 10, mayonesa 10, salsa-de-tomate-ketchup 10
hamburguesa-de-pollo-casera|Hamburguesa casera de pollo|rapida|pechuga|210|1 hamburguesa|210|pan-para-hamburguesa-o-perro 55, pechuga-de-pollo-a-la-plancha 100, tomate 30, lechuga-batavia 15, mayonesa 10
mazorcada|Mazorcada|rapida|desgranado maíz|220|1 porción|250|maiz-tierno-enlatado 100, queso-mozzarella-entero 30, papas-fosforito 15, pechuga-de-pollo-hervida 50, mayonesa 10, salsa-de-tomate-ketchup 10, mantequilla-con-sal 5
choripan|Choripán|rapida|chorizo en pan|180|1 unidad|180|pan-frances 70, chorizo-frito 90, hogao 20
chorizo-con-arepa|Chorizo con arepa|platos|asado|150|1 porción|150|chorizo-frito 80, arepa-blanca 70
fritanga|Fritanga|platos|picada chicharrón morcilla|450|1 porción|450|chicharron 50, chorizo-frito 50, morcilla 50, costilla-de-cerdo-cocida 60, papa-cocida-sin-cascara 80, platano-maduro-frito 60, yuca-cocida 60, arepa-blanca 50
sandwich-de-jamon-y-queso|Sándwich de jamón y queso|platos|sanduche|133|1 sándwich|133|pan-blanco-tajado 58, jamon-de-cerdo 40, queso-mozzarella-entero 30, mantequilla-con-sal 5
sandwich-de-atun|Sándwich de atún casero|platos|sanduche integral|179|1 sándwich|179|pan-integral-tajado 64, atun-en-agua-enlatado 60, mayonesa 15, tomate 30, lechuga-batavia 10
sandwich-de-pollo-y-aguacate|Sándwich de pollo y aguacate|platos|sanduche integral|204|1 sándwich|204|pan-integral-tajado 64, pechuga-de-pollo-a-la-plancha 80, aguacate-hass 30, tomate 30
tostada-con-aguacate-y-huevo|Tostada integral con aguacate y huevo|platos|avocado toast|150|1 porción|150|pan-integral-tostado 50, aguacate-hass 50, huevo-pochado 50, sal 0.5
wrap-de-pollo-casero|Wrap de pollo con yogur|platos|tortilla integral fitness|195|1 unidad|195|tortilla-integral 45, pechuga-de-pollo-a-la-plancha 80, lechuga-batavia 20, tomate 30, yogur-griego-natural-entero 20
huevos-pericos|Huevos pericos|huevos|revueltos con tomate y cebolla|135|1 porción|135|huevo-crudo 100, tomate 30, cebolla-larga 15, aceite-de-soya 5, sal 1
huevos-con-salchicha|Huevos con salchicha|huevos|desayuno|145|1 porción|145|huevo-crudo 100, salchicha-cocida 50, aceite-de-soya 4
omelet-de-jamon-y-queso|Omelet de jamón y queso|huevos|tortilla francesa|155|1 porción|155|huevo-crudo 100, jamon-de-cerdo 30, queso-mozzarella-entero 30, mantequilla-con-sal 5
omelet-de-claras-con-espinaca|Omelet de claras con espinaca|huevos|fitness|160|1 porción|160|clara-de-huevo-pasteurizada 150, espinaca-cruda 40, aceite-de-oliva 5, sal 0.8
huevos-rancheros|Huevos rancheros|platos|mexicanos|260|1 porción|260|huevo-frito 100, tortilla-de-maiz 50, frijoles-refritos-enlatados 60, hogao 50
calentado|Calentado de fríjoles y arroz|platos|recalentado paisa|310|1 porción|310|arroz-blanco-con-aceite 150, frijol-cargamanto-cocido 120, hogao 40, aceite-de-soya 8, sal 1
calentado-paisa-completo|Calentado con huevo y arepa|platos|desayuno paisa|420|1 porción|420|calentado 300, huevo-frito 50, arepa-blanca 70
changua|Changua|platos|caldo de leche y huevo|350|1 plato|350|leche-entera 150, huevo-crudo 50, cebolla-larga 10, cilantro 3, calados 10, sal 2
caldo-de-costilla|Caldo de costilla|platos|sopa res desayuno|450|1 plato|450|costilla-de-res-cocida 70, papa-cocida-sin-cascara 100, cebolla-larga 10, cilantro 3, sal 3
caldo-de-pollo-con-papa|Caldo de pollo con papa|platos|consomé sopa|400|1 plato|400|pechuga-de-pollo-hervida 60, papa-cocida-sin-cascara 80, cilantro 3, sal 3
avena-cocida-con-leche|Avena cocida con leche|platos|colada porridge|240|1 plato|240|avena-en-hojuelas-cruda 40, leche-entera 200, azucar-blanca 8, canela-en-polvo 1
avena-overnight|Avena trasnochada con yogur y fruta|platos|overnight oats fitness|310|1 porción|310|avena-en-hojuelas-cruda 40, yogur-griego-natural-entero 100, leche-entera 100, banano 60, semillas-de-chia 10
ajiaco|Ajiaco santafereño con crema y alcaparras|platos|sopa bogotana pollo guascas|600|1 plato|600|pechuga-de-pollo-hervida 100, papa-cocida-sin-cascara 100, papa-amarilla-cruda 80, mazorca-cocida 80, cebolla-larga 10, cilantro 3, crema-de-leche-para-batir 20, alcaparras 5, sal 4
sancocho-de-gallina|Sancocho de gallina|platos|valluno sopa|700|1 plato|700|gallina-cocida-sin-piel 120, yuca-cruda 80, platano-verde-crudo 80, papa-cocida-sin-cascara 80, mazorca-cocida 60, cebolla-larga 15, cilantro 5, sal 5
sancocho-de-res|Sancocho de res|platos|sopa carne|700|1 plato|700|centro-de-pierna-de-res-estofado 100, yuca-cruda 80, platano-verde-crudo 80, papa-cocida-sin-cascara 80, mazorca-cocida 60, cebolla-larga 15, cilantro 5, sal 5
sancocho-de-pescado|Sancocho de pescado|platos|bagre sopa|650|1 plato|650|bagre-crudo 120, yuca-cruda 100, platano-verde-crudo 100, cebolla-larga 15, tomate 30, cilantro 5, sal 5
sancocho-trifasico|Sancocho trifásico|platos|res cerdo gallina sopa|800|1 plato|800|gallina-cocida-sin-piel 60, centro-de-pierna-de-res-estofado 60, lomo-de-cerdo-asado 60, yuca-cruda 80, platano-verde-crudo 80, papa-cocida-sin-cascara 80, mazorca-cocida 60, cilantro 5, sal 6
mondongo|Mondongo|platos|sopa de callos|600|1 plato|600|callo-de-res-cocido 100, lomo-de-cerdo-asado 30, chorizo-frito 20, papa-cocida-sin-cascara 80, yuca-cruda 60, zanahoria-cruda 30, arveja-verde-cocida 30, hogao 40, cilantro 5, sal 4
sopa-de-lentejas|Sopa de lentejas|platos|lenteja|400|1 plato|400|lentejas-cocidas 150, papa-cocida-sin-cascara 60, zanahoria-cruda 30, hogao 30, sal 2.5
sopa-de-verduras|Sopa de verduras|platos|vegetales|350|1 plato|350|zanahoria-cruda 40, papa-cocida-sin-cascara 60, habichuela-cruda 30, arveja-verde-cocida 30, apio 10, cebolla-cabezona 10, sal 2.5
sopa-de-arroz|Sopa de arroz|platos|casera|350|1 plato|350|arroz-blanco-crudo 20, papa-cocida-sin-cascara 60, zanahoria-cruda 30, arveja-verde-cocida 20, aceite-de-soya 3, sal 2.5
sopa-de-pasta|Sopa de pasta|platos|fideos casera|350|1 plato|350|pasta-cruda 30, papa-cocida-sin-cascara 60, zanahoria-cruda 30, hogao 20, sal 2.5
sopa-de-platano|Sopa de plátano|platos|verde|400|1 plato|400|platano-verde-crudo 80, costilla-de-res-cocida 40, papa-cocida-sin-cascara 40, hogao 20, sal 3
sopa-de-cuchuco|Cuchuco de trigo con costilla de cerdo|platos|boyacense espinazo sopa|400|1 plato|400|trigo-bulgur-crudo 30, costilla-de-cerdo-cocida 60, papa-cocida-sin-cascara 60, habas-secas-cocidas 30, arveja-verde-cocida 20, sal 3
mute-santandereano|Mute santandereano|platos|sopa maíz|450|1 plato|450|maiz-peto-cocido 60, callo-de-res-cocido 40, lomo-de-cerdo-asado 40, garbanzos-cocidos 30, papa-cocida-sin-cascara 40, pasta-cruda 10, hogao 20, sal 3
cocido-boyacense|Cocido boyacense|platos|puchero|500|1 plato|500|lomo-de-cerdo-asado 60, centro-de-pierna-de-res-estofado 50, chorizo-frito 30, papa-cocida-sin-cascara 100, mazorca-cocida 60, arveja-verde-cocida 30, habas-secas-cocidas 40, sal 3
crema-de-ahuyama|Crema de ahuyama|platos|zapallo sopa|280|1 plato|280|ahuyama-cruda 150, leche-entera 60, cebolla-cabezona 15, mantequilla-con-sal 6, sal 2
crema-de-pollo|Crema de pollo|platos|sopa|300|1 plato|300|pechuga-de-pollo-hervida 40, leche-entera 100, harina-de-trigo 10, mantequilla-con-sal 8, cebolla-cabezona 10, sal 2
crema-de-champinones|Crema de champiñones|platos|hongos sopa|280|1 plato|280|champinones-crudos 80, leche-entera 100, harina-de-trigo 10, mantequilla-con-sal 8, sal 2
crema-de-espinaca|Crema de espinaca|platos|sopa|280|1 plato|280|espinaca-cruda 80, leche-entera 100, harina-de-trigo 10, mantequilla-con-sal 8, sal 2
viudo-de-bagre|Viudo de pescado|platos|tolimense huilense bagre|550|1 plato|550|bagre-crudo 150, yuca-cruda 100, platano-verde-crudo 100, papa-cocida-sin-cascara 80, hogao 50, sal 4
cazuela-de-mariscos|Cazuela de mariscos|platos|coco camarón|400|1 plato|400|camarones-crudos 80, calamar-crudo 40, mejillones-crudos 40, tilapia-cruda 50, leche-de-coco-enlatada 60, crema-de-leche-para-batir 20, hogao 40, sal 3
mazamorra-con-leche|Mazamorra con leche|platos|peto maíz|250|1 plato|250|maiz-peto-cocido 100, leche-entera 150
frijoles-colombianos|Fríjoles guisados con plátano|legumbres|frisoles paisas|350|1 plato|300|frijol-cargamanto-cocido 200, platano-verde-crudo 40, zanahoria-cruda 20, hogao 30, sal 2
frijoles-con-pezuna|Fríjoles con pezuña|platos|garra cerdo|400|1 plato|400|frijoles-colombianos 300, patas-de-cerdo-cocidas 60, sal 0.5
cazuela-de-frijoles|Cazuela de fríjoles|platos|chicharrón paisa|470|1 cazuela|470|frijoles-colombianos 250, carne-molida-de-res-85-magra-cocida 50, chicharron 30, chorizo-frito 30, platano-maduro-frito 50, aguacate-hass 40, hogao 20
lentejas-guisadas|Lentejas guisadas|legumbres|guiso|290|1 plato|250|lentejas-cocidas 200, hogao 50, papa-cocida-sin-cascara 40, sal 1.5
garbanzos-guisados|Garbanzos guisados con chorizo|platos|guiso|280|1 plato|280|garbanzos-cocidos 200, chorizo-frito 30, hogao 50, sal 1.5
bandeja-paisa|Bandeja paisa|platos|antioqueña típico|760|1 bandeja|760|arroz-blanco-con-aceite 150, frijoles-colombianos 150, carne-molida-de-res-85-magra-cocida 80, chicharron 60, chorizo-frito 50, huevo-frito 50, platano-maduro-frito 80, arepa-blanca 50, aguacate-hass 60, hogao 30
arroz-con-pollo|Arroz con pollo casero|platos|colombiano verduras|390|1 plato|350|arroz-blanco-con-aceite 200, pechuga-de-pollo-hervida 80, zanahoria-cruda 30, arveja-verde-cocida 30, habichuela-cruda 20, pimenton-rojo-crudo 15, cebolla-cabezona 15, aceite-de-soya 6, sal 2
arroz-chino-colombiano|Arroz chino mixto|platos|pollo cerdo camarón|370|1 porción|350|arroz-blanco-cocido 200, pechuga-de-pollo-hervida 40, lomo-de-cerdo-asado 30, jamon-de-cerdo 20, camarones-cocidos 20, cebolla-larga 10, zanahoria-cruda 20, germinados-de-frijol-mungo 20, salsa-de-soya 10, aceite-de-soya 8
arroz-atollado|Arroz atollado|platos|valluno cerdo|450|1 plato|400|arroz-blanco-crudo 70, costilla-de-cerdo-cocida 60, chorizo-frito 30, papa-cocida-sin-cascara 50, hogao 40, huevo-cocido 25, sal 3
arroz-con-camarones|Arroz con camarones|platos|mariscos costeño|350|1 plato|350|arroz-blanco-cocido 200, camarones-cocidos 100, hogao 50, aceite-de-soya 6, sal 2
lechona|Lechona tolimense|platos|cerdo arveja|200|1 porción|200|pernil-de-cerdo-asado 90, arveja-seca-cocida 60, arroz-blanco-cocido 30, manteca-de-cerdo 5, chicharron 15, sal 2
tamal-tolimense|Tamal tolimense|platos|hoja de plátano|400|1 tamal|400|harina-de-maiz-amarillo-integral 60, arroz-blanco-cocido 40, arveja-verde-cocida 30, cabeza-de-lomo-de-cerdo-estofada 50, panceta-de-cerdo-cruda 20, contramuslo-de-pollo-con-piel-crudo 50, huevo-cocido 25, zanahoria-cruda 20, papa-cocida-sin-cascara 30, hogao 30, sal 4
tamal-cundinamarques|Tamal santafereño|platos|bogotano cundinamarqués|350|1 tamal|350|harina-de-maiz-blanca-precocida 70, cabeza-de-lomo-de-cerdo-estofada 50, contramuslo-de-pollo-con-piel-crudo 50, garbanzos-cocidos 20, zanahoria-cruda 20, arveja-verde-cocida 20, hogao 20, sal 3.5
sudado-de-pollo|Sudado de pollo|platos|guiso papa yuca|400|1 plato|400|contramuslo-de-pollo-sin-piel-hervido 150, papa-cocida-sin-cascara 120, yuca-cruda 60, hogao 60, aceite-de-soya 5, sal 3
sudado-de-res|Sudado de res|platos|guiso carne papa yuca|380|1 plato|380|centro-de-pierna-de-res-estofado 120, papa-cocida-sin-cascara 120, yuca-cruda 60, hogao 60, aceite-de-soya 5, sal 3
pollo-guisado|Pollo guisado|platos|en salsa criolla|220|1 porción|220|contramuslo-de-pollo-sin-piel-hervido 150, hogao 60, sal 1.5
carne-guisada|Carne de res guisada|platos|en salsa criolla|200|1 porción|200|centro-de-pierna-de-res-estofado 130, hogao 60, sal 1.5
carne-molida-guisada|Carne molida guisada|platos|picadillo res|200|1 porción|180|carne-molida-de-res-85-magra-cocida 150, hogao 50, sal 1.5
carne-desmechada|Carne desmechada|platos|ropa vieja mechada|210|1 porción|180|sobrebarriga-de-res-cocida 150, hogao 60, sal 1.5
posta-negra|Posta negra cartagenera|platos|res panela|170|1 porción|170|muchacho-de-res-asado 130, azucar-morena 15, cebolla-cabezona 20, salsa-inglesa 8, aceite-de-soya 8, sal 2
sobrebarriga-en-salsa|Sobrebarriga en salsa criolla|platos|res|230|1 porción|230|sobrebarriga-de-res-cocida 150, hogao 70, cerveza 30, sal 2
lengua-en-salsa|Lengua en salsa|platos|res|190|1 porción|190|lengua-de-res-cocida 120, hogao 60, crema-de-leche-para-batir 20, sal 1.5
higado-encebollado|Hígado encebollado|platos|res cebolla|180|1 porción|180|higado-de-res-frito 130, cebolla-cabezona 60, aceite-de-soya 8, sal 1.5
bistec-a-caballo|Bistec a caballo|platos|res huevo|230|1 porción|230|centro-de-pierna-de-res-asado 120, huevo-frito 50, hogao 60
chuleta-valluna|Chuleta valluna|platos|cerdo apanada|160|1 unidad|180|chuleta-de-cerdo-cruda 130, harina-de-trigo 12, huevo-crudo 15, pan-rallado 20, aceite-de-soya 15, sal 1.5
milanesa-de-res|Milanesa de res apanada|platos|carne apanada|150|1 unidad|150|centro-de-pierna-de-res-crudo 120, harina-de-trigo 10, huevo-crudo 15, pan-rallado 20, aceite-de-soya 15, sal 1.5
milanesa-de-pollo|Pechuga de pollo apanada casera|platos|milanesa|160|1 unidad|160|pechuga-de-pollo-cruda 130, harina-de-trigo 10, huevo-crudo 15, pan-rallado 20, aceite-de-soya 15, sal 1.5
mojarra-frita|Mojarra o tilapia frita|pescado|pescado frito solo carne|165|1 unidad|180|tilapia-cruda 200, harina-de-trigo 8, aceite-de-soya 15, sal 2
trucha-al-ajillo|Trucha al ajillo|pescado|mantequilla ajo|160|1 filete|160|trucha-cruda 180, mantequilla-con-sal 12, ajo 6, sal 2
bagre-sudado|Bagre en salsa criolla|pescado|sudado|200|1 porción|200|bagre-crudo 150, hogao 80, sal 2
pargo-en-salsa-de-coco|Pescado en salsa de coco|pescado|pargo costeño|220|1 porción|220|pargo-crudo 150, leche-de-coco-enlatada 60, hogao 40, sal 2
pabellon-criollo|Pabellón criollo|platos|venezolano|450|1 plato|450|arroz-blanco-con-aceite 150, frijol-negro-cocido 120, carne-desmechada 100, platano-maduro-frito 80
lomo-saltado|Lomo saltado|platos|peruano res papas arroz|430|1 plato|430|cadera-de-res-asada 120, papas-a-la-francesa 80, tomate 60, cebolla-roja 50, salsa-de-soya 10, aceite-de-soya 10, arroz-blanco-cocido 120
gallo-pinto|Gallo pinto|platos|arroz y fríjol costarricense|280|1 plato|250|arroz-blanco-cocido 150, frijol-negro-cocido 100, cebolla-cabezona 20, pimenton-rojo-crudo 10, aceite-de-soya 8, sal 1.5
feijoada|Feijoada|platos|brasileña fríjol negro cerdo|290|1 plato|350|frijol-negro-cocido 200, lomo-de-cerdo-asado 40, chorizo-frito 30, tocineta-frita 10, hogao 20, sal 1.5
chilaquiles|Chilaquiles con pollo|platos|mexicanos totopos|240|1 plato|300|totopos-de-maiz 60, salsa-mexicana-de-tomate-pico-de-gallo 100, queso-cotija 20, crema-agria 20, pechuga-de-pollo-hervida 50
burrito-de-pollo|Burrito de pollo casero|platos|mexicano|340|1 burrito|340|tortilla-de-harina 70, pechuga-de-pollo-a-la-plancha 80, arroz-blanco-cocido 60, frijol-negro-cocido 50, queso-mozzarella-entero 20, aguacate-hass 30, salsa-mexicana-de-tomate-pico-de-gallo 30
burrito-de-carne|Burrito de carne casero|platos|mexicano res|340|1 burrito|340|tortilla-de-harina 70, carne-molida-de-res-85-magra-cocida 80, arroz-blanco-cocido 60, frijol-negro-cocido 50, queso-mozzarella-entero 20, aguacate-hass 30, salsa-mexicana-de-tomate-pico-de-gallo 30
burrito-bowl|Tazón tipo burrito con pollo|platos|bowl|480|1 tazón|480|arroz-blanco-cocido 120, frijol-negro-cocido 80, pechuga-de-pollo-a-la-plancha 100, maiz-tierno-enlatado 40, aguacate-hass 40, tomate 40, lechuga-romana 30, salsa-mexicana-de-tomate-pico-de-gallo 30
bowl-de-pollo-y-arroz-integral|Pollo con arroz integral y verduras|platos|bowl fitness|455|1 plato|455|arroz-integral-cocido 150, pechuga-de-pollo-a-la-plancha 150, brocoli-cocido 100, zanahoria-cocida 50, aceite-de-oliva 5, sal 2
pollo-salteado-con-verduras|Pollo salteado con verduras|platos|wok|260|1 porción|260|pechuga-de-pollo-a-la-plancha 120, brocoli-crudo 60, zanahoria-cruda 40, pimenton-rojo-crudo 40, aceite-de-soya 8, salsa-de-soya 10
pasta-con-pollo-en-crema|Pasta con pollo en salsa de crema|platos|alfredo champiñones|360|1 plato|350|pasta-cocida 200, pechuga-de-pollo-a-la-plancha 80, crema-de-leche-para-batir 40, champinones-crudos 40, queso-parmesano-rallado 8, sal 2
pasta-carbonara|Pasta a la carbonara|platos|tocineta huevo|270|1 plato|270|pasta-cocida 200, tocineta-frita 30, huevo-crudo 30, queso-parmesano-rallado 20
pasta-con-carne-casera|Pasta con carne molida|platos|espagueti casero|370|1 plato|350|pasta-cocida 200, carne-molida-de-res-85-magra-cocida 80, salsa-de-tomate-para-pasta 100
sushi-roll-california|Sushi rollo california|platos|maki kanikama|210|8 piezas|210|arroz-de-grano-corto-cocido 120, surimi 30, aguacate-hass 25, pepino-cohombro-pelado 20, alga-nori-cruda 3, vinagre-blanco 8, azucar-blanca 3, ajonjoli 2, sal 1
sushi-roll-de-salmon|Sushi rollo de salmón y queso crema|platos|maki philadelphia|210|8 piezas|210|arroz-de-grano-corto-cocido 120, salmon-de-criadero-crudo 40, queso-crema 20, aguacate-hass 20, alga-nori-cruda 3, vinagre-blanco 8, azucar-blanca 3, sal 1
nigiri-de-salmon|Nigiri de salmón|platos|sushi|36|1 pieza|36|arroz-de-grano-corto-cocido 20, salmon-de-criadero-crudo 15, vinagre-blanco 1.5, azucar-blanca 0.5, sal 0.2
ceviche-de-camaron|Ceviche de camarón colombiano|platos|coctel salsa rosada|200|1 copa|200|camarones-cocidos 120, salsa-de-tomate-ketchup 30, mayonesa 15, jugo-de-limon-tahiti 20, cebolla-roja 20, cilantro 3
ceviche-de-pescado|Ceviche de pescado peruano|platos|cebiche limón|320|1 plato|320|tilapia-cruda 150, jugo-de-limon-tahiti 40, cebolla-roja 40, aji-rojo-picante 5, cilantro 5, batata-cocida 50, mazorca-cocida 40, sal 2
causa-limena|Causa limeña de atún|platos|peruana papa|250|1 porción|250|papa-amarilla-cruda 150, atun-en-agua-enlatado 50, mayonesa 20, aguacate-hass 30, jugo-de-limon-tahiti 8, aji-rojo-picante 3, sal 2
ensalada-mixta|Ensalada de lechuga, tomate y cebolla|verduras|ensalada roja casera|155|1 porción|155|lechuga-batavia 60, tomate 60, cebolla-cabezona 20, jugo-de-limon-tahiti 10, aceite-de-soya 5, sal 0.8
ensalada-de-aguacate|Ensalada de aguacate y tomate|verduras|cebolla|188|1 porción|188|aguacate-hass 80, tomate 80, cebolla-cabezona 20, jugo-de-limon-tahiti 8, sal 1
ensalada-de-repollo-y-zanahoria|Ensalada de repollo y zanahoria con limón|verduras|casera|135|1 porción|135|repollo-crudo 80, zanahoria-cruda 40, jugo-de-limon-tahiti 10, aceite-de-soya 5, sal 1
ensalada-cesar-con-pollo|Ensalada césar con pollo|platos|lechuga parmesano|255|1 plato|255|lechuga-romana 100, pechuga-de-pollo-a-la-plancha 100, crutones 15, queso-parmesano-rallado 10, aderezo-cesar 30
ensalada-griega|Ensalada griega|platos|feta aceitunas|250|1 plato|250|pepino-cohombro-con-cascara 80, tomate 80, queso-feta 40, aceitunas-negras 20, cebolla-roja 20, aceite-de-oliva 10
ensalada-de-pollo|Ensalada de pollo con mayonesa|platos|apio manzana|175|1 porción|175|pechuga-de-pollo-hervida 100, apio 20, manzana-con-cascara 30, mayonesa 25
ensalada-rusa|Ensalada rusa|platos|papa zanahoria arveja|175|1 porción|150|papa-cocida-sin-cascara 80, zanahoria-cocida 40, arveja-verde-cocida 30, mayonesa 25, sal 0.8
ensalada-de-frutas|Ensalada de frutas frescas|frutas|picada|250|1 taza|200|banano 50, papaya 60, melon-cantalupo 60, fresas 40, manzana-con-cascara 40
ensalada-de-frutas-con-helado|Ensalada de frutas con helado y queso|dulces|lechera|295|1 porción|295|ensalada-de-frutas 200, helado-de-vainilla 60, queso-fresco 20, leche-condensada 15
bocadillo|Bocadillo de guayaba|dulces|veleño panelitas|100|1 tajada|30|guayaba 85, azucar-blanca 62
bocadillo-con-queso|Bocadillo con queso|dulces|guayaba|70|1 porción|70|bocadillo 30, queso-fresco 40
natilla-colombiana|Natilla colombiana|dulces|navidad panela|600|1 porción|120|leche-entera 500, fecula-de-maiz 60, azucar-morena 100, mantequilla-con-sal 10, canela-en-polvo 2
arroz-con-leche-casero|Arroz con leche casero|dulces|postre|750|1 taza|220|arroz-blanco-crudo 100, leche-entera 700, azucar-blanca 80, uvas-pasas 20, canela-en-polvo 2
brevas-con-arequipe|Brevas con arequipe|dulces|higos en almíbar|90|1 unidad|90|higo 60, azucar-morena 15, arequipe 25
oblea-con-arequipe|Oblea con arequipe|dulces|obleas|42|1 oblea|42|cono-de-helado-de-oblea 12, arequipe 30
fresas-con-crema|Fresas con crema|dulces|postre|200|1 porción|200|fresas 150, crema-de-leche-para-batir 40, azucar-blanca 10
merengon-de-fresa|Merengón de fresa|dulces|merengue crema|175|1 porción|175|clara-de-huevo-cruda 25, azucar-blanca 45, crema-de-leche-para-batir 40, fresas 80
torta-tres-leches|Torta de tres leches|dulces|postre|140|1 porción|140|bizcocho-esponjoso 60, leche-condensada 30, leche-evaporada 30, crema-de-leche-para-batir 20
cuajada-con-melao|Cuajada con melao|dulces|queso miel de caña|105|1 porción|105|queso-fresco 80, miel-de-cana 25
postre-de-maracuya|Postre de maracuyá|dulces|esponjado|105|1 porción|120|leche-condensada 40, crema-de-leche-para-batir 40, jugo-puro-de-maracuya 25
hojuelas|Hojuelas|dulces|fritas navidad|100|1 unidad|30|harina-de-trigo 55, huevo-crudo 12, azucar-blanca 8, mantequilla-con-sal 6, aceite-de-soya 18
salpicon-de-frutas|Salpicón de frutas|bebidas|fruta picada con jugo|210|1 vaso|250|papaya 50, banano 30, sandia 40, pina 30, jugo-de-naranja-natural 60
tinto-con-azucar|Tinto con azúcar|bebidas|café negro|1000|1 pocillo|120|cafe-negro 970, azucar-blanca 40
cafe-con-leche|Café con leche sin azúcar|bebidas|latte|1000|1 taza|240|cafe-negro 500, leche-entera 500
cafe-con-leche-y-azucar|Café con leche con azúcar|bebidas|dulce|1000|1 taza|240|cafe-negro 480, leche-entera 500, azucar-blanca 40
cafe-pintado|Café pintado (perico)|bebidas|pintadito|1000|1 pocillo|150|cafe-negro 750, leche-entera 200, azucar-blanca 50
capuchino|Capuchino sin azúcar|bebidas|cappuccino|1000|1 taza|240|leche-entera 700, cafe-espresso 300
chocolate-con-leche-caliente-colombiano|Chocolate caliente en leche|bebidas|santafereño pastilla|1000|1 taza|240|leche-entera 900, chocolate-de-mesa-con-azucar 90
chocolate-en-agua|Chocolate en agua|bebidas|caliente pastilla|1000|1 taza|240|chocolate-de-mesa-con-azucar 90
aguapanela|Aguapanela|bebidas|agua de panela|1000|1 vaso|250|azucar-morena 100
aguapanela-con-limon|Aguapanela con limón|bebidas|agua de panela|1000|1 vaso|250|azucar-morena 100, jugo-de-limon-tahiti 40
aguapanela-con-leche|Aguapanela con leche|bebidas|agua de panela|1000|1 taza|240|azucar-morena 80, leche-entera 500
avena-colombiana|Avena fría colombiana|bebidas|bebida de avena con leche|1000|1 vaso|250|avena-en-hojuelas-cruda 60, leche-entera 500, azucar-blanca 70, canela-en-polvo 2
limonada-sin-azucar|Limonada natural sin azúcar|bebidas|limón|1000|1 vaso|250|jugo-de-limon-tahiti 100
limonada-con-azucar|Limonada natural con azúcar|bebidas|limón dulce|1000|1 vaso|250|jugo-de-limon-tahiti 100, azucar-blanca 90
limonada-de-coco|Limonada de coco|bebidas|cartagenera|1000|1 vaso|250|leche-de-coco-enlatada 100, jugo-de-limon-tahiti 100, azucar-blanca 90
refajo|Refajo|bebidas|cerveza con gaseosa|1000|1 vaso|250|cerveza 500, gaseosa-tipo-cream-soda 500
michelada|Michelada|bebidas|cerveza limón sal|964|1 vaso|300|cerveza 900, jugo-de-limon-tahiti 60, sal 4
batido-de-proteina-con-agua|Batido de proteína con agua|suplementos|whey shake|280|1 vaso|280|proteina-de-suero-en-polvo-whey 30
batido-de-proteina-con-leche-y-banano|Batido de proteína con leche y banano|suplementos|whey shake|380|1 vaso|380|proteina-de-suero-en-polvo-whey 30, leche-entera 250, banano 100
batido-de-banano-avena-y-mani|Batido de banano, avena y maní|suplementos|volumen|396|1 vaso|396|leche-entera 250, banano 100, avena-en-hojuelas-cruda 30, mantequilla-de-mani-cremosa 16
jugo-de-lulo-sin-azucar|Jugo de lulo en agua sin azúcar|bebidas|naranjilla natural|1000|1 vaso|250|lulo-pulpa-congelada 350
jugo-de-lulo-con-azucar|Jugo de lulo en agua con azúcar|bebidas|naranjilla natural dulce|1000|1 vaso|250|lulo-pulpa-congelada 350, azucar-blanca 90
jugo-de-mora-sin-azucar|Jugo de mora en agua sin azúcar|bebidas|castilla natural|1000|1 vaso|250|mora 300
jugo-de-mora-con-azucar|Jugo de mora en agua con azúcar|bebidas|castilla natural dulce|1000|1 vaso|250|mora 300, azucar-blanca 80
jugo-de-maracuya-sin-azucar|Jugo de maracuyá en agua sin azúcar|bebidas|parchita natural|1000|1 vaso|250|jugo-puro-de-maracuya 200
jugo-de-maracuya-con-azucar|Jugo de maracuyá en agua con azúcar|bebidas|parchita natural dulce|1000|1 vaso|250|jugo-puro-de-maracuya 200, azucar-blanca 100
jugo-de-guanabana-sin-azucar|Jugo de guanábana en agua sin azúcar|bebidas|graviola natural|1000|1 vaso|250|guanabana 300
jugo-de-guanabana-con-azucar|Jugo de guanábana en agua con azúcar|bebidas|graviola natural dulce|1000|1 vaso|250|guanabana 300, azucar-blanca 80
jugo-de-mango-sin-azucar|Jugo de mango en agua sin azúcar|bebidas|natural|1000|1 vaso|250|mango 400
jugo-de-mango-con-azucar|Jugo de mango en agua con azúcar|bebidas|natural dulce|1000|1 vaso|250|mango 400, azucar-blanca 70
jugo-de-guayaba-sin-azucar|Jugo de guayaba en agua sin azúcar|bebidas|natural|1000|1 vaso|250|guayaba 300
jugo-de-guayaba-con-azucar|Jugo de guayaba en agua con azúcar|bebidas|natural dulce|1000|1 vaso|250|guayaba 300, azucar-blanca 80
jugo-de-fresa-sin-azucar|Jugo de fresa en agua sin azúcar|bebidas|frutilla natural|1000|1 vaso|250|fresas 350
jugo-de-fresa-con-azucar|Jugo de fresa en agua con azúcar|bebidas|frutilla natural dulce|1000|1 vaso|250|fresas 350, azucar-blanca 80
jugo-de-pina-sin-azucar|Jugo de piña en agua sin azúcar|bebidas|ananá natural|1000|1 vaso|250|pina 400
jugo-de-pina-con-azucar|Jugo de piña en agua con azúcar|bebidas|ananá natural dulce|1000|1 vaso|250|pina 400, azucar-blanca 60
jugo-de-papaya-sin-azucar|Jugo de papaya en agua sin azúcar|bebidas|natural|1000|1 vaso|250|papaya 400
jugo-de-papaya-con-azucar|Jugo de papaya en agua con azúcar|bebidas|natural dulce|1000|1 vaso|250|papaya 400, azucar-blanca 60
jugo-de-sandia-sin-azucar|Jugo de sandía en agua sin azúcar|bebidas|patilla natural|1000|1 vaso|250|sandia 800
jugo-de-sandia-con-azucar|Jugo de sandía en agua con azúcar|bebidas|patilla natural dulce|1000|1 vaso|250|sandia 800, azucar-blanca 40
jugo-de-melon-sin-azucar|Jugo de melón en agua sin azúcar|bebidas|natural|1000|1 vaso|250|melon-cantalupo 600
jugo-de-melon-con-azucar|Jugo de melón en agua con azúcar|bebidas|natural dulce|1000|1 vaso|250|melon-cantalupo 600, azucar-blanca 50
jugo-de-tamarindo-sin-azucar|Jugo de tamarindo en agua sin azúcar|bebidas|natural|1000|1 vaso|250|tamarindo 80
jugo-de-tamarindo-con-azucar|Jugo de tamarindo en agua con azúcar|bebidas|natural dulce|1000|1 vaso|250|tamarindo 80, azucar-blanca 100
jugo-de-mora-en-leche-sin-azucar|Jugo de mora en leche sin azúcar|bebidas|castilla batido sorbete|1000|1 vaso|250|mora 250, leche-entera 750
jugo-de-mora-en-leche-con-azucar|Jugo de mora en leche con azúcar|bebidas|castilla batido sorbete dulce|1000|1 vaso|250|mora 250, leche-entera 700, azucar-blanca 60
jugo-de-guanabana-en-leche-sin-azucar|Jugo de guanábana en leche sin azúcar|bebidas|batido sorbete|1000|1 vaso|250|guanabana 250, leche-entera 750
jugo-de-guanabana-en-leche-con-azucar|Jugo de guanábana en leche con azúcar|bebidas|batido sorbete dulce|1000|1 vaso|250|guanabana 250, leche-entera 700, azucar-blanca 60
jugo-de-mango-en-leche-sin-azucar|Jugo de mango en leche sin azúcar|bebidas|batido sorbete|1000|1 vaso|250|mango 250, leche-entera 750
jugo-de-mango-en-leche-con-azucar|Jugo de mango en leche con azúcar|bebidas|batido sorbete dulce|1000|1 vaso|250|mango 250, leche-entera 700, azucar-blanca 60
jugo-de-fresa-en-leche-sin-azucar|Jugo de fresa en leche sin azúcar|bebidas|frutilla batido sorbete|1000|1 vaso|250|fresas 250, leche-entera 750
jugo-de-fresa-en-leche-con-azucar|Jugo de fresa en leche con azúcar|bebidas|frutilla batido sorbete dulce|1000|1 vaso|250|fresas 250, leche-entera 700, azucar-blanca 60
jugo-de-banano-en-leche-sin-azucar|Jugo de banano en leche sin azúcar|bebidas|banana guineo batido sorbete|1000|1 vaso|250|banano 250, leche-entera 750
jugo-de-banano-en-leche-con-azucar|Jugo de banano en leche con azúcar|bebidas|banana guineo batido sorbete dulce|1000|1 vaso|250|banano 250, leche-entera 700, azucar-blanca 60
jugo-de-papaya-en-leche-sin-azucar|Jugo de papaya en leche sin azúcar|bebidas|batido sorbete|1000|1 vaso|250|papaya 250, leche-entera 750
jugo-de-papaya-en-leche-con-azucar|Jugo de papaya en leche con azúcar|bebidas|batido sorbete dulce|1000|1 vaso|250|papaya 250, leche-entera 700, azucar-blanca 60
`;

const RUTA_SALIDA = new URL('../public/datos/alimentos.json', import.meta.url);

// ---------- Lectura de la fuente ----------

// Nutrientes de FoodData Central, en orden de preferencia cuando hay varios códigos.
const NUTRIENTES = {
  kcal: [1008, 2048, 2047], proteina: [1003], carbohidrato: [1005], grasa: [1004],
  fibra: [1079], azucar: [2000, 1063], saturada: [1258], sodio_mg: [1093],
};

function* filasCsv(texto) {
  let fila = [], campo = '', comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c !== '"') campo += c;
      else if (texto[i + 1] === '"') { campo += '"'; i++; }
      else comillas = false;
    } else if (c === '"') comillas = true;
    else if (c === ',') { fila.push(campo); campo = ''; }
    else if (c === '\n') { fila.push(campo); yield fila; fila = []; campo = ''; }
    else if (c !== '\r') campo += c;
  }
  if (campo || fila.length) { fila.push(campo); yield fila; }
}

function tabla(ruta) {
  const filas = filasCsv(readFileSync(ruta, 'utf8'));
  const cabeza = filas.next().value;
  return Array.from(filas, (f) => Object.fromEntries(cabeza.map((c, i) => [c, f[i]])));
}

function buscar(carpeta, prueba) {
  for (const e of readdirSync(carpeta, { withFileTypes: true })) {
    const ruta = join(carpeta, e.name);
    const hallado = e.isDirectory() ? buscar(ruta, prueba) : prueba(ruta) && ruta;
    if (hallado) return hallado;
  }
  return null;
}

export function leerFuente(carpeta, pedidos) {
  const comida = buscar(carpeta, (r) => /sr_legacy.*[\\/]food\.csv$/.test(r));
  const base = buscar(carpeta, (r) => /foundation_food.*\.json$/i.test(r));
  if (!comida || !base) throw new Error(`Faltan las descargas en ${carpeta}: se necesitan SR Legacy (CSV) y Foundation Foods (JSON), descomprimidas.`);
  const sr = join(comida, '..');
  const fuente = new Map();
  for (const f of tabla(comida)) {
    if (pedidos.has(+f.fdc_id)) fuente.set(+f.fdc_id, { original: f.description, nutrientes: {}, medidas: [] });
  }
  for (const n of tabla(join(sr, 'food_nutrient.csv'))) {
    const a = fuente.get(+n.fdc_id);
    if (a && n.amount !== '') a.nutrientes[n.nutrient_id] = +n.amount;
  }
  const unidades = Object.fromEntries(tabla(join(sr, 'measure_unit.csv')).map((u) => [u.id, u.name]));
  for (const p of tabla(join(sr, 'food_portion.csv')).sort((a, b) => a.seq_num - b.seq_num)) {
    const unidad = unidades[p.measure_unit_id];
    fuente.get(+p.fdc_id)?.medidas.push({
      texto: [unidad === 'undetermined' ? '' : unidad, p.portion_description, p.modifier].filter(Boolean).join(' ').trim().toLowerCase(),
      cantidad: +p.amount || 1, gramos: +p.gram_weight,
    });
  }
  for (const f of JSON.parse(readFileSync(base, 'utf8')).FoundationFoods) {
    if (!pedidos.has(f.fdcId)) continue;
    fuente.set(f.fdcId, {
      original: f.description,
      nutrientes: Object.fromEntries(f.foodNutrients.filter((n) => n.amount != null).map((n) => [n.nutrient.id, n.amount])),
      medidas: (f.foodPortions ?? []).map((p) => ({
        texto: [p.measureUnit?.name === 'undetermined' ? '' : p.measureUnit?.name, p.modifier].filter(Boolean).join(' ').toLowerCase(),
        cantidad: p.amount || p.value || 1, gramos: p.gramWeight,
      })),
    });
  }
  return fuente;
}

export function nutrientes(a) {
  return Object.fromEntries(Object.entries(NUTRIENTES).map(([campo, codigos]) => {
    const codigo = codigos.find((c) => a.nutrientes[c] != null);
    // El carbohidrato se calcula por diferencia y en algunas carnes queda apenas bajo cero.
    return [campo, codigo === undefined ? null : Math.max(0, a.nutrientes[codigo])];
  }));
}

// ---------- Porciones ----------

const femenino = (s) => /(a|ción)$/.test(s.split(' ')[0]);
const TAMANOS = [['medium', 'mediano', 'mediana'], ['large', 'grande', 'grande'], ['small', 'pequeño', 'pequeña']];
// [expresión sobre el texto de la medida, etiqueta]
const MEDIDAS = [
  [/^cup\b/, '1 taza'], [/^(tbsp|tablespoon)/, '1 cucharada'], [/^(tsp|teaspoon)/, '1 cucharadita'], [/^slice/, '1 tajada'],
  [/^fillet/, '1 filete'], [/^(piece|pieces)\b/, '1 trozo'], [/^steak/, '1 corte'], [/^chop\b/, '1 chuleta'],
  [/^patty/, '1 unidad'], [/^link\b/, '1 unidad'], [/^frankfurter/, '1 salchicha'], [/^sausage/, '1 unidad'],
  [/^can\b/, '1 lata'], [/^bottle/, '1 botella'], [/^sandwich/, '1 sándwich'], [/^item|^each\b|^unit\b/, '1 unidad'],
  [/^bar\b/, '1 barra'], [/^cookie/, '1 galleta'], [/^cracker/, '1 galleta'], [/^roll\b/, '1 pan'], [/^muffin/, '1 unidad'],
  [/^doughnut|^donut/, '1 dona'], [/^tortilla/, '1 tortilla'], [/^bagel/, '1 bagel'], [/^pancake/, '1 pancake'], [/^waffle/, '1 waffle'],
  [/^pita/, '1 pan pita'], [/^croissant/, '1 croissant'], [/^scoop/, '1 medida'], [/^(packet|envelope|sachet)/, '1 sobre'],
  [/^(package|pouch|bag)\b/, '1 paquete'], [/^breast/, '1 pechuga'], [/^thigh/, '1 contramuslo'], [/^drumstick/, '1 pierna'],
  [/^wing/, '1 ala'], [/^fruit/, '1 unidad'], [/^(nut|kernel|almond)/, '1 unidad'], [/^olive/, '1 aceituna'],
  [/^date\b/, '1 dátil'], [/^fig\b/, '1 higo'], [/^(leaf|leaves)/, '1 hoja'], [/^spear/, '1 unidad'], [/^ear\b/, '1 mazorca'],
  [/^(stalk|rib)\b/, '1 tallo'], [/^clove/, '1 diente'], [/^(container|carton)/, '1 envase'], [/^pat\b/, '1 cuadrito'],
  [/^stick/, '1 barra'], [/^(serving|nlea serving|portion)/, '1 porción'], [/^cone\b/, '1 cono'], [/^taco\b/, '1 taco'],
  [/^burrito/, '1 burrito'], [/^order/, '1 orden'],
];

function porciones(a, spec, grupo) {
  const lista = [];
  const medidasUtiles = a.medidas.filter((m) => !m.texto.includes('yield from'));
  const gramos = (m) => Math.round(m.cantidad === 0.5 ? m.gramos : m.gramos / m.cantidad);
  const rotulo = (etiqueta, m) => (m.cantidad === 0.5 ? etiqueta.replace(/^1 /, '½ ') : etiqueta);
  const agregar = (etiqueta, g) => {
    if (lista.length < 3 && g >= 1 && g <= 1000 && !lista.some((p) => p[0] === etiqueta || p[1] === g)) lista.push([etiqueta, g]);
  };
  let sustantivo = null;
  for (const parte of spec ? spec.split(';') : []) {
    if (parte.startsWith('@')) sustantivo = parte.slice(1);
    else if (parte.includes('=')) { const [e, g] = parte.split('='); agregar(e, +g); }
    else {
      const [etiqueta, expresion] = parte.split('~');
      const m = medidasUtiles.find((x) => new RegExp(expresion).test(x.texto));
      if (m) agregar(etiqueta, gramos(m));
    }
  }
  if (sustantivo) {
    for (const [ingles, m, f] of TAMANOS) {
      const hallada = medidasUtiles.find((x) => x.texto.startsWith(ingles) || x.texto.startsWith(`fruit, ${ingles}`));
      if (hallada) agregar(`1 ${sustantivo} ${femenino(sustantivo) ? f : m}`, gramos(hallada));
    }
    if (!lista.length) {
      const unidad = medidasUtiles.find((x) => /^(fruit|unit|item|each|sandwich|burger|egg)/.test(x.texto));
      if (unidad) agregar(`1 ${sustantivo}`, gramos(unidad));
    }
  }
  const bebida = grupo === 'bebidas';
  const onza = medidasUtiles.find((x) => x.texto.startsWith('fl oz'));
  // Con onzas líquidas en la fuente, el vaso y la botella salen de su densidad.
  if (bebida && onza && !lista.length) {
    const porOnza = onza.gramos / onza.cantidad;
    agregar('1 vaso (240 ml)', Math.round(porOnza * 8));
    if (!/^(café|té|infusión)/i.test(a.nombre)) agregar('1 botella o lata (355 ml)', Math.round(porOnza * 12));
  }
  for (const [expresion, etiqueta] of MEDIDAS) {
    if (lista.length >= (sustantivo ? 2 : 3)) break;
    // En las bebidas la taza y la lata ya quedaron cubiertas por el vaso.
    if (bebida && lista.length && /^1 (taza|lata|botella|cucharada|porción)/.test(etiqueta)) continue;
    const m = medidasUtiles.find((x) => expresion.test(x.texto));
    if (m) agregar(rotulo(etiqueta === '1 taza' && bebida ? '1 vaso' : etiqueta, m), gramos(m));
  }
  if (!lista.length) lista.push(['100 g', 100]);
  return lista;
}

// ---------- Armado ----------

export const idDe = (nombre) => nombre.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const lineas = (texto) => texto.split('\n').map((l) => l.trim()).filter(Boolean);
const redondear = (campo, v) => (v === null ? null : campo === 'kcal' || campo === 'sodio_mg' ? Math.round(v) : Math.round(v * 10) / 10);
const palabras = (texto) => idDe(texto).split('-');
// Los sinónimos no repiten palabras del nombre (ni quedan conectores sueltos).
const sinonimos = (otros, nombre) => {
  const usadas = new Set([...palabras(nombre), 'de', 'en', 'con', 'para', 'y', 'a']);
  return otros.split(' ').filter((p) => p && !palabras(p).every((q) => usadas.has(q))).join(' ');
};
const fila = (id, nombre, grupo, valores, medidas, otros, origen) =>
  [id, nombre, grupo, ...CAMPOS.slice(3, 11).map((c) => redondear(c, valores[c])), medidas, sinonimos(otros, nombre), origen];

export function armar(carpeta) {
  const elegidos = Object.entries(ALIMENTOS).flatMap(([grupo, texto]) => lineas(texto).map((l) => {
    const [fdc, nombre, otros = '', spec = ''] = l.split('|');
    return { fdc: +fdc, nombre, grupo, otros, spec };
  }));
  const fuente = leerFuente(carpeta, new Set(elegidos.map((e) => e.fdc)));
  // Un id ya publicado se conserva aunque se corrija el nombre.
  const previos = new Map();
  if (existsSync(RUTA_SALIDA)) {
    for (const f of JSON.parse(readFileSync(RUTA_SALIDA, 'utf8')).alimentos) if (f[13] !== 'receta') previos.set(f[13], f[0]);
  }
  const filas = [], porId = new Map(), originales = {};
  const meter = (f, valores) => {
    if (porId.has(f[0])) throw new Error(`id repetido: ${f[0]}`);
    porId.set(f[0], valores);
    filas.push(f);
  };
  for (const e of elegidos) {
    const a = fuente.get(e.fdc);
    if (!a) throw new Error(`No está en la fuente: ${e.fdc} ${e.nombre}`);
    const valores = nutrientes(a);
    if (['kcal', 'proteina', 'carbohidrato', 'grasa'].some((c) => valores[c] === null)) {
      throw new Error(`Sin energía o macros: ${e.fdc} ${e.nombre}`);
    }
    const origen = `usda:${e.fdc}`;
    const id = previos.get(origen) ?? idDe(e.nombre);
    originales[id] = a.original;
    meter(fila(id, e.nombre, e.grupo, valores, porciones({ ...a, nombre: e.nombre }, e.spec, e.grupo), e.otros, origen), valores);
  }
  for (const l of lineas(RECETAS)) {
    const [id, nombre, grupo, otros, peso, porcion, gramos, ingredientes] = l.split('|');
    const partes = ingredientes.split(',').map((p) => p.trim().split(' '));
    const valores = {};
    for (const campo of CAMPOS.slice(3, 11)) {
      let suma = 0;
      for (const [ing, g] of partes) {
        const v = porId.get(ing);
        if (!v) throw new Error(`Receta ${id}: no existe el ingrediente ${ing}`);
        suma = suma === null || v[campo] === null ? null : suma + (v[campo] * g) / 100;
      }
      valores[campo] = suma === null ? null : (suma * 100) / peso;
    }
    meter(fila(id, nombre, grupo, valores, [[porcion, +gramos]], otros, 'receta'), valores);
  }
  return { datos: { campos: CAMPOS, grupos: GRUPOS, alimentos: filas }, originales };
}

if (process.argv[1]?.endsWith('alimentos.mjs')) {
  const carpeta = process.argv[2];
  if (!carpeta) {
    console.error('Uso: node scripts/alimentos.mjs <carpeta de descargas>');
    process.exit(1);
  }
  const { datos } = armar(carpeta);
  writeFileSync(RUTA_SALIDA, JSON.stringify(datos));
  const contar = (f) => datos.alimentos.reduce((c, a) => ({ ...c, [f(a)]: (c[f(a)] ?? 0) + 1 }), {});
  console.log(`${datos.alimentos.length} alimentos, ${(JSON.stringify(datos).length / 1024).toFixed(0)} KB`);
  console.log(contar((a) => a[2]));
  console.log(contar((a) => a[13].split(':')[0]));
}
