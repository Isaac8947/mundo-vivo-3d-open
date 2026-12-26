/* ============================================================
   mv-35 · Multi-idioma (español, inglés, portugués, ruso)
   ------------------------------------------------------------
   El español es el idioma fuente del juego: todo el texto nace
   en español en los módulos y aquí se traduce al vuelo en el
   DOM (nodos de texto y atributos title/aria-label/placeholder)
   con un diccionario de frases completas, patrones para los
   textos con números o nombres propios, y sustitución de
   frases conocidas dentro de textos dinámicos (paneles,
   crónica, avisos). Un MutationObserver traduce lo que los
   demás módulos pintan después, sin tocar su lógica.
   Se elige en Opciones → Idioma (y en la pantalla de inicio);
   al abrir, se detecta el idioma del navegador. La elección
   viaja dentro del archivo de partida descargado.
   Los nombres propios (ciudades, naciones, personas, semilla)
   nunca se traducen: no están en el diccionario.
   ============================================================ */
(function(){
"use strict";
var LANGS=["es","en","pt","ru"];
var LANG_NAMES={es:"Español",en:"English",pt:"Português",ru:"Русский"};
var TITLES={
  es:"Mundo Vivo 3D — Planeta y Sistema Solar",
  en:"Living World 3D — Planet and Solar System",
  pt:"Mundo Vivo 3D — Planeta e Sistema Solar",
  ru:"Живой мир 3D — планета и солнечная система"
};
function detectLang(){
  var list=(navigator.languages&&navigator.languages.length)?
    navigator.languages:[navigator.language||"es"];
  for(var i=0;i<list.length;i++){
    var code=String(list[i]||"").slice(0,2).toLowerCase();
    if(LANGS.indexOf(code)>=0) return code;
  }
  return "es";
}
var lang=detectLang();
window.MV_LANG=lang;

/* Diccionario: clave = texto español exacto; valor = [en, pt, ru].
   El orden importa solo para la sustitución por frases: se
   aplican primero las claves más largas. */
var D={
/* ---- Núcleo de la interfaz ---- */
"Idioma":["Language","Idioma","Язык"],
"Idioma del juego":["Game language","Idioma do jogo","Язык игры"],
"Elige el idioma de la interfaz. Los nombres de tus ciudades, naciones y seres se quedan como nacieron.":
["Choose the interface language. The names of your cities, nations and beings stay as they were born.",
 "Escolha o idioma da interface. Os nomes das suas cidades, nações e seres ficam como nasceram.",
 "Выберите язык интерфейса. Названия ваших городов, наций и существ останутся такими, какими родились."],
"Opciones":["Settings","Opções","Настройки"],
"Opciones (O)":["Settings (O)","Opções (O)","Настройки (O)"],
"Cerrar opciones":["Close settings","Fechar opções","Закрыть настройки"],
"Listo":["Done","Pronto","Готово"],
"Cancelar":["Cancel","Cancelar","Отмена"],
"Guía":["Guide","Guia","Гид"],
"Reportes":["Reports","Relatórios","Отчёты"],
"Mundo":["World","Mundo","Мир"],
"Evolución":["Evolution","Evolução","Эволюция"],
"Naciones":["Nations","Nações","Нации"],
"Capítulos":["Chapters","Capítulos","Главы"],
"Crónica":["Chronicle","Crônica","Хроника"],
"Sistema solar":["Solar system","Sistema solar","Солнечная система"],
"Nuevo universo":["New universe","Novo universo","Новая вселенная"],
"Nuevo":["New","Novo","Новая"],
"Sistema":["System","Sistema","Система"],
"Cómo jugar":["How to play","Como jogar","Как играть"],
"Cómo jugar (H)":["How to play (H)","Como jogar (H)","Как играть (H)"],
"Cerrar ayuda":["Close help","Fechar ajuda","Закрыть справку"],
"Cerrar panel":["Close panel","Fechar painel","Закрыть панель"],
"Panel del mundo":["World panel","Painel do mundo","Панель мира"],
"Panel del mundo (P)":["World panel (P)","Painel do mundo (P)","Панель мира (P)"],
"Secciones del panel":["Panel sections","Seções do painel","Разделы панели"],
"Cámara y panel":["Camera and panel","Câmera e painel","Камера и панель"],
"Acercar":["Zoom in","Aproximar","Приблизить"],
"Alejar":["Zoom out","Afastar","Отдалить"],
"Acercar (+)":["Zoom in (+)","Aproximar (+)","Приблизить (+)"],
"Alejar (−)":["Zoom out (−)","Afastar (−)","Отдалить (−)"],
"Rotación automática":["Auto-rotation","Rotação automática","Автовращение"],
"Rotación automática (R)":["Auto-rotation (R)","Rotação automática (R)","Автовращение (R)"],
"Velocidad del tiempo":["Time speed","Velocidade do tempo","Скорость времени"],
"Pausar el tiempo":["Pause time","Pausar o tempo","Пауза"],
"Pausar / reanudar (Espacio)":["Pause / resume (Space)","Pausar / retomar (Espaço)","Пауза / продолжить (Пробел)"],
"Velocidad normal":["Normal speed","Velocidade normal","Обычная скорость"],
"Doble velocidad":["Double speed","Velocidade dupla","Двойная скорость"],
"Cuádruple velocidad":["Quadruple speed","Velocidade quádrupla","Четверная скорость"],
"Sonido":["Sound","Som","Звук"],
"Silenciar el sonido":["Mute sound","Silenciar o som","Выключить звук"],
"Guía y lista de tareas (L)":["Guide and task list (L)","Guia e lista de tarefas (L)","Гид и список задач (L)"],
"Reportes de Nara (N)":["Nara's reports (N)","Relatórios de Nara (N)","Отчёты Нары (N)"],
"Ver el sistema solar":["View the solar system","Ver o sistema solar","Смотреть солнечную систему"],
"Sistema solar con semilla única (G)":["Solar system with a unique seed (G)","Sistema solar com semente única (G)","Солнечная система с уникальным зерном (G)"],
"Cerrar este universo y empezar otro":["Close this universe and start another","Fechar este universo e começar outro","Закрыть эту вселенную и начать новую"],
"Estado del planeta":["Planet status","Estado do planeta","Состояние планеты"],
"Fe · tu energía":["Faith · your energy","Fé · sua energia","Вера · ваша энергия"],
"Hora · Estación":["Time · Season","Hora · Estação","Время · сезон"],
"Población":["Population","População","Население"],
"Ciudades":["Cities","Cidades","Города"],
"Animales":["Animals","Animais","Животные"],
"Tierra · Temp.":["Land · Temp.","Terra · Temp.","Суша · темп."],
"Animales vivos":["Living animals","Animais vivos","Живые животные"],
"Ciudades fundadas":["Cities founded","Cidades fundadas","Основанные города"],
"Habitantes en las ciudades":["Inhabitants in the cities","Habitantes nas cidades","Жители городов"],
"Superficie de tierra y temperatura media":["Land surface and mean temperature","Superfície de terra e temperatura média","Площадь суши и средняя температура"],
"Hora y estación en el centro de tu vista":["Time and season at the center of your view","Hora e estação no centro da sua vista","Время и сезон в центре вашего обзора"],
"· Año":["· Year","· Ano","· Год"],
"Planeta joven":["Young planet","Planeta jovem","Молодая планета"],
"Vida primitiva":["Primitive life","Vida primitiva","Примитивная жизнь"],
"Era verde":["Green era","Era verde","Зелёная эра"],
"Era de las bestias":["Era of beasts","Era das bestas","Эра зверей"],
"Primeras tribus":["First tribes","Primeiras tribos","Первые племена"],
"Era de las ciudades":["Era of cities","Era das cidades","Эра городов"],
"Civilización":["Civilization","Civilização","Цивилизация"],
"Era espacial":["Space era","Era espacial","Космическая эра"],
"Vista planetaria ·":["Planetary view ·","Vista planetária ·","Вид планеты ·"],
"LOD adaptativo":["Adaptive LOD","LOD adaptativo","Адаптивный LOD"],
"FPS · calidad adaptativa":["FPS · adaptive quality","FPS · qualidade adaptativa","FPS · адаптивное качество"],
"Tu objetivo: volver a casa":["Your goal: go back home","Seu objetivo: voltar para casa","Ваша цель: вернуться домой"],
"Hacerlo":["Do it","Fazer","Сделать"],
"Ocultar el objetivo por ahora":["Hide the goal for now","Ocultar o objetivo por enquanto","Скрыть цель пока"],
"Tu objetivo y el siguiente paso":["Your goal and the next step","Seu objetivo e o próximo passo","Ваша цель и следующий шаг"],
"Toca para ver el objetivo completo":["Tap to see the full goal","Toque para ver o objetivo completo","Нажмите, чтобы увидеть цель целиком"],
"Tu planeta en 3D":["Your planet in 3D","Seu planeta em 3D","Ваша планета в 3D"],
"Poderes divinos":["Divine powers","Poderes divinos","Божественные силы"],
"Categorías de poderes":["Power categories","Categorias de poderes","Категории сил"],
"Pincel":["Brush","Pincel","Кисть"],
"Fuerza":["Strength","Força","Сила"],
"Especie que vas a crear":["Species you will create","Espécie que você vai criar","Вид, который вы создадите"],
"Automática según el bioma":["Automatic by biome","Automática conforme o bioma","Автоматически по биому"],
"Elige qué especie vas a crear":["Choose which species to create","Escolha qual espécie criar","Выберите вид для создания"],
"Ocultar":["Hide","Ocultar","Скрыть"],
"Ver":["View","Ver","Смотреть"],
"Ayudar":["Help","Ajudar","Помочь"],
"Ahora no":["Not now","Agora não","Не сейчас"],
"Una oración de tu pueblo":["A prayer from your people","Uma oração do seu povo","Молитва вашего народа"],
"Oración de un ciudadano":["A citizen's prayer","Oração de um cidadão","Молитва гражданина"],
"Apartar la oración por ahora":["Set the prayer aside for now","Apartar a oração por enquanto","Отложить молитву пока"],
"Apartarla por ahora":["Set it aside for now","Apartá-la por enquanto","Отложить пока"],
"Volar hasta quien reza":["Fly to the one praying","Voar até quem reza","Лететь к молящемуся"],
"Aquí reza · toca para verle":["Praying here · tap to see them","Reza aqui · toque para ver","Здесь молятся · нажмите, чтобы увидеть"],
"Aquí reza un ciudadano. Toca para verle":["A citizen is praying here. Tap to see them","Um cidadão reza aqui. Toque para ver","Здесь молится гражданин. Нажмите, чтобы увидеть"],
"Abrir la oración apartada":["Open the set-aside prayer","Abrir a oração apartada","Открыть отложенную молитву"],
"Colonia del Destructor":["Destroyer colony","Colônia do Destruidor","Колония Разрушителя"],
"Hacer las paces":["Make peace","Fazer as pazes","Заключить мир"],
"Declarar la guerra":["Declare war","Declarar guerra","Объявить войну"],
"Pagar tributo":["Pay tribute","Pagar tributo","Платить дань"],
"Apartar la tarjeta de la colonia por ahora":["Set the colony card aside for now","Apartar o cartão da colônia por enquanto","Отложить карточку колонии пока"],
"Volar hasta la colonia":["Fly to the colony","Voar até a colônia","Лететь к колонии"],
"Ficha completa del territorio":["Full territory record","Ficha completa do território","Полная карточка территории"],
"Cerrar la ficha del territorio":["Close the territory record","Fechar a ficha do território","Закрыть карточку территории"],
"Cerrar información":["Close information","Fechar informação","Закрыть информацию"],
"MINIMAPA · TÚ ESTÁS SEÑALADO EN DORADO":["MINIMAP · YOU ARE MARKED IN GOLD","MINIMAPA · VOCÊ ESTÁ MARCADO EM DOURADO","МИНИ-КАРТА · ВЫ ОТМЕЧЕНЫ ЗОЛОТОМ"],
"Minimapa. Toca un punto para volar hasta allí en el planeta 3D.":
["Minimap. Tap a point to fly there on the 3D planet.",
 "Minimapa. Toque um ponto para voar até lá no planeta 3D.",
 "Мини-карта. Нажмите точку, чтобы полететь туда на планете 3D."],
"TÚ":["YOU","VOCÊ","ВЫ"],
"TÚ · El Primero":["YOU · The First","VOCÊ · O Primeiro","ВЫ · Первый"],
"El Primero":["The First","O Primeiro","Первый"],
"Localizarme":["Locate me","Localizar-me","Найти меня"],
"Tú estás aquí: El Primero. Toca para volar hasta él":
["You are here: The First. Tap to fly to him",
 "Você está aqui: O Primeiro. Toque para voar até ele",
 "Вы здесь: Первый. Нажмите, чтобы полететь к нему"],
"Tú estás aquí · toca para localizarte":["You are here · tap to locate yourself","Você está aqui · toque para se localizar","Вы здесь · нажмите, чтобы найти себя"],
"Localizarme: volar hasta El Primero, tu viva imagen en el planeta":
["Locate me: fly to The First, your living image on the planet",
 "Localizar-me: voar até O Primeiro, sua viva imagem no planeta",
 "Найти меня: лететь к Первому, вашему живому образу на планете"],
"Localizarme siempre (tecla Y): vuelas hasta El Primero y lo sigues":
["Always locate me (key Y): fly to The First and follow him",
 "Localizar-me sempre (tecla Y): você voa até O Primeiro e o segue",
 "Всегда находить меня (клавиша Y): лететь к Первому и следовать за ним"],
"⚠ Invasión":["⚠ Invasion","⚠ Invasão","⚠ Вторжение"],
"Ver u ocultar el detalle de la batalla":["Show or hide battle details","Mostrar ou ocultar o detalhe da batalha","Показать или скрыть детали битвы"],
"Batalla de invasión: destruye la flota en cinco minutos o su rayo principal lo destruirá todo":
["Invasion battle: destroy the fleet in five minutes or its main beam will destroy everything",
 "Batalha de invasão: destrua a frota em cinco minutos ou seu raio principal destruirá tudo",
 "Битва вторжения: уничтожьте флот за пять минут, иначе главный луч уничтожит всё"],
"De otra galaxia":["From another galaxy","De outra galáxia","Из другой галактики"],
"EL DESTRUCTOR":["THE DESTROYER","O DESTRUIDOR","РАЗРУШИТЕЛЬ"],
"cientos de naves guerreras":["hundreds of warships","centenas de naves de guerra","сотни боевых кораблей"],
"Saltar ›":["Skip ›","Pular ›","Пропустить ›"],
"Cinemática: se abre un portal y llega el Destructor con cientos de naves guerreras":
["Cinematic: a portal opens and the Destroyer arrives with hundreds of warships",
 "Cinemática: um portal se abre e o Destruidor chega com centenas de naves de guerra",
 "Ролик: открывается портал, и Разрушитель прибывает с сотнями боевых кораблей"],
"Cerrar benchmark":["Close benchmark","Fechar benchmark","Закрыть бенчмарк"],
/* ---- Carga, lore e inicio ---- */
"presenta":["presents","apresenta","представляет"],
"Despertando el planeta…":["Waking the planet…","Despertando o planeta…","Пробуждаем планету…"],
"Un dios exiliado busca volver a casa ·":["An exiled god seeks a way home ·","Um deus exilado busca voltar para casa ·","Изгнанный бог ищет путь домой ·"],
"Un dios exiliado busca volver a casa":["An exiled god seeks a way home","Um deus exilado busca voltar para casa","Изгнанный бог ищет путь домой"],
"Consejo: al crear vida, créate a ti primero. El Primero será tu viva imagen en el mundo.":
["Tip: when creating life, create yourself first. The First will be your living image in the world.",
 "Dica: ao criar vida, crie você primeiro. O Primeiro será sua viva imagem no mundo.",
 "Совет: создавая жизнь, сначала создайте себя. Первый станет вашим живым образом в мире."],
"Cargando Mundo Vivo 3D":["Loading Living World 3D","Carregando Mundo Vivo 3D","Загрузка «Живого мира 3D»"],
"Progreso de carga":["Loading progress","Progresso de carregamento","Прогресс загрузки"],
"El exiliado Tipo IV":["The Type IV exile","O exilado Tipo IV","Изгнанник Типа IV"],
"Tu objetivo":["Your goal","Seu objetivo","Ваша цель"],
"Alcanza el Tipo IV.":["Reach Type IV.","Alcance o Tipo IV.","Достигните Типа IV."],
"Abre el Umbral. Vuelve a casa.":["Open the Threshold. Go back home.","Abra o Umbral. Volte para casa.","Откройте Порог. Вернитесь домой."],
"Vivo":["Living","Vivo","Живой"],
"Un juego de":["A game by","Um jogo de","Игра от"],
"Nara · Voz del Umbral":["Nara · Voice of the Threshold","Nara · Voz do Umbral","Нара · Голос Порога"],
"Elegir mi mundo":["Choose my world","Escolher meu mundo","Выбрать мой мир"],
"Simulador de dios · Un solo planeta":["God simulator · One single planet","Simulador de deus · Um só planeta","Симулятор бога · Одна планета"],
"Caíste en un planeta":["You fell onto a planet","Você caiu em um planeta","Вы упали на планету"],
"sin vida":["without life","sem vida","без жизни"],
"de un universo":["in a universe","de um universo","во вселенной"],
"ya habitado":["already inhabited","já habitado","уже населённой"],
": las civilizaciones vecinas existían antes de ti. Crea tu vida y eleva tu civilización al":
[": the neighboring civilizations existed before you. Create your life and raise your civilization to",
 ": as civilizações vizinhas existiam antes de você. Crie sua vida e eleve sua civilização ao",
 ": соседние цивилизации существовали до вас. Создайте свою жизнь и поднимите цивилизацию до"],
"Tipo IV":["Type IV","Tipo IV","Тип IV"],
"para volver a casa.":["to go back home.","para voltar para casa.","чтобы вернуться домой."],
"Tu objetivo en tres pasos":["Your goal in three steps","Seu objetivo em três passos","Ваша цель в три шага"],
"Paso 1":["Step 1","Passo 1","Шаг 1"],
"Paso 2":["Step 2","Passo 2","Шаг 2"],
"Meta":["Goal","Meta","Цель"],
"Crea vida":["Create life","Crie vida","Создайте жизнь"],
"Funda ciudades":["Found cities","Funde cidades","Основывайте города"],
"Tipo IV · vuelve a casa":["Type IV · go back home","Tipo IV · volte para casa","Тип IV · вернитесь домой"],
"Modo de juego":["Game mode","Modo de jogo","Режим игры"],
"Historia":["Story","História","История"],
"Caída al azar":["Random fall","Queda ao acaso","Случайное падение"],
"Solitario":["Solo","Solitário","Одиночный"],
"Elige tu mundo":["Choose your world","Escolha seu mundo","Выберите свой мир"],
"Creativo ∞":["Creative ∞","Criativo ∞","Творческий ∞"],
"Elige · todo ∞":["Choose · everything ∞","Escolha · tudo ∞","Выбирайте · всё ∞"],
"No eliges el planeta ni sus biomas: apareces al azar. Solo tu apariencia es tuya al materializarte.":
["You don't choose the planet or its biomes: you appear at random. Only your appearance is yours when you materialize.",
 "Você não escolhe o planeta nem seus biomas: aparece ao acaso. Só sua aparência é sua ao se materializar.",
 "Вы не выбираете планету и её биомы: вы появляетесь случайно. При материализации ваше только внешность."],
"Materializarme al azar":["Materialize at random","Materializar-me ao acaso","Материализоваться случайно"],
"· Música: «El Umbral en calma»":["· Music: “The Threshold at Rest”","· Música: «O Umbral em calma»","· Музыка: «Порог в покое»"],
"Tu materialización":["Your materialization","Sua materialização","Ваша материализация"],
"Tu caída es al azar":["Your fall is random","Sua queda é ao acaso","Ваше падение случайно"],
"En Historia no eliges el planeta: solo":["In Story you don't choose the planet: only","Na História você não escolhe o planeta: só","В «Истории» вы не выбираете планету: только"],
"tu apariencia":["your appearance","sua aparência","ваша внешность"],
". El mundo se revela al despertar.":[". The world reveals itself when you wake.",". O mundo se revela ao despertar.",". Мир откроется при пробуждении."],
"Lo que no se elige en Historia":["What is not chosen in Story","O que não se escolhe na História","Что не выбирается в «Истории»"],
"Planeta · ?":["Planet · ?","Planeta · ?","Планета · ?"],
"Biomas · ?":["Biomes · ?","Biomas · ?","Биомы · ?"],
"Clima · ?":["Climate · ?","Clima · ?","Климат · ?"],
"Océanos · ?":["Oceans · ?","Oceanos · ?","Океаны · ?"],
"Elegir mi apariencia":["Choose my appearance","Escolher minha aparência","Выбрать мою внешность"],
"Crear a El Primero":["Create The First","Criar O Primeiro","Создать Первого"],
"Todavía no elegiste tu apariencia: es tu única elección antes de caer.":
["You haven't chosen your appearance yet: it is your only choice before falling.",
 "Você ainda não escolheu sua aparência: é sua única escolha antes de cair.",
 "Вы ещё не выбрали внешность: это ваш единственный выбор перед падением."],
"Preferencia de tipo de planeta":["Planet type preference","Preferência de tipo de planeta","Предпочтение типа планеты"],
"Equilibrado":["Balanced","Equilibrado","Сбалансированная"],
"Continentes y océanos":["Continents and oceans","Continentes e oceanos","Континенты и океаны"],
"Archipiélago":["Archipelago","Arquipélago","Архипелаг"],
"Islas y mares cálidos":["Islands and warm seas","Ilhas e mares quentes","Острова и тёплые моря"],
"Supercontinente":["Supercontinent","Supercontinente","Суперконтинент"],
"Una sola masa de tierra":["A single landmass","Uma só massa de terra","Единый массив суши"],
"Oceánico":["Oceanic","Oceânico","Океаническая"],
"Casi todo agua":["Almost all water","Quase tudo água","Почти всё вода"],
"Volcánico":["Volcanic","Vulcânico","Вулканическая"],
"Cordilleras y tierra joven":["Mountain ranges and young land","Cordilheiras e terra jovem","Горные хребты и молодая земля"],
"Glacial":["Glacial","Glacial","Ледниковая"],
"Frío, hielo y tundra":["Cold, ice and tundra","Frio, gelo e tundra","Холод, лёд и тундра"],
"Desértico":["Desert","Desértico","Пустынная"],
"Calor y poca lluvia":["Heat and little rain","Calor e pouca chuva","Жара и мало дождя"],
"Tu historia":["Your story","Sua história","Ваша история"],
"Lore":["Lore","Lore","Лор"],
"▶ Origen · 15 s":["▶ Origin · 15 s","▶ Origem · 15 s","▶ Начало · 15 с"],
"Tareas":["Tasks","Tarefas","Задачи"],
"Leer el lore central: la historia completa del exiliado Tipo IV":
["Read the central lore: the full story of the Type IV exile",
 "Ler o lore central: a história completa do exilado Tipo IV",
 "Читать центральный лор: полную историю изгнанника Типа IV"],
"Ver la cinemática de origen de 15 segundos":["Watch the 15-second origin cinematic","Ver a cinemática de origem de 15 segundos","Смотреть 15-секундный ролик о начале"],
"Ver la lista de tareas para crear vida":["See the task list for creating life","Ver a lista de tarefas para criar vida","Смотреть список задач по созданию жизни"],
"Arrastrar: girar · Rueda / pellizco: zoom · Clic derecho: girar con cualquier poder · Espacio: pausa":
["Drag: rotate · Wheel / pinch: zoom · Right-click: rotate with any power · Space: pause",
 "Arrastar: girar · Roda / pinça: zoom · Clique direito: girar com qualquer poder · Espaço: pausa",
 "Перетаскивание: вращение · Колесо / щипок: масштаб · Правая кнопка: вращение с любой силой · Пробел: пауза"],
"El Primero · tú":["The First · you","O Primeiro · você","Первый · вы"],
"el que despertó primero":["the one who woke first","o que despertou primeiro","тот, кто проснулся первым"],
"Saltar la caída":["Skip the fall","Pular a queda","Пропустить падение"],
"Tu llegada: el portal se abre sobre tu planeta y caes como un haz de luz":
["Your arrival: the portal opens over your planet and you fall as a beam of light",
 "Sua chegada: o portal se abre sobre seu planeta e você cai como um feixe de luz",
 "Ваше прибытие: портал открывается над планетой, и вы падаете лучом света"],
"Planeta 3D interactivo. Arrastra para girarlo, usa la rueda o pellizca para acercarte desde el planeta entero hasta una criatura, y elige un poder para moldear el terreno.":
["Interactive 3D planet. Drag to rotate it, use the wheel or pinch to zoom from the whole planet down to a creature, and choose a power to shape the terrain.",
 "Planeta 3D interativo. Arraste para girá-lo, use a roda ou pinça para aproximar do planeta inteiro até uma criatura, e escolha um poder para moldar o terreno.",
 "Интерактивная планета 3D. Перетаскивайте, чтобы вращать, колесом или щипком приближайтесь от всей планеты до существа и выбирайте силу, чтобы менять рельеф."],
/* ---- Sistema solar ---- */
"Controles del sistema solar":["Solar system controls","Controles do sistema solar","Управление солнечной системой"],
"Vistas del espacio":["Space views","Vistas do espaço","Виды космоса"],
"Cenital":["Top-down","Zenital","Сверху"],
"Sol":["Sun","Sol","Солнце"],
"Seguir":["Follow","Seguir","Следовать"],
"Ver todo el sistema, encuadrado en el espacio libre":
["See the whole system, framed in the free space",
 "Ver todo o sistema, enquadrado no espaço livre",
 "Видеть всю систему целиком"],
"Ver las órbitas desde arriba":["See the orbits from above","Ver as órbitas de cima","Видеть орбиты сверху"],
"Acercarse a la estrella":["Move closer to the star","Aproximar-se da estrela","Приблизиться к звезде"],
"Seguir el planeta seleccionado":["Follow the selected planet","Seguir o planeta selecionado","Следовать за выбранной планетой"],
"Cosmos":["Cosmos","Cosmos","Космос"],
"Observar un fenómeno natural del cosmos":["Observe a natural phenomenon of the cosmos","Observar um fenômeno natural do cosmos","Наблюдать природное явление космоса"],
"Observar un fenómeno natural del cosmos; no puedes interferir en otros mundos":
["Observe a natural phenomenon of the cosmos; you cannot interfere in other worlds",
 "Observar um fenômeno natural do cosmos; você não pode interferir em outros mundos",
 "Наблюдать природное явление космоса; вмешиваться в другие миры нельзя"],
"Empezar un universo nuevo":["Start a new universe","Começar um universo novo","Начать новую вселенную"],
"Mostrar u ocultar nombres":["Show or hide names","Mostrar ou ocultar nomes","Показать или скрыть названия"],
"Semilla, reglas, red interplanetaria y crónica (M)":
["Seed, rules, interplanetary network and chronicle (M)",
 "Semente, regras, rede interplanetária e crônica (M)",
 "Зерно, правила, межпланетная сеть и хроника (M)"],
"Abrir semilla, reglas, red interplanetaria y crónica":
["Open seed, rules, interplanetary network and chronicle",
 "Abrir semente, regras, rede interplanetária e crônica",
 "Открыть зерно, правила, межпланетную сеть и хронику"],
"Ocultar la interfaz":["Hide the interface","Ocultar a interface","Скрыть интерфейс"],
"Ocultar la interfaz y ver solo el sistema (U)":
["Hide the interface and see only the system (U)",
 "Ocultar a interface e ver só o sistema (U)",
 "Скрыть интерфейс и видеть только систему (U)"],
"Mostrar la interfaz (U)":["Show the interface (U)","Mostrar a interface (U)","Показать интерфейс (U)"],
"Interfaz":["Interface","Interface","Интерфейс"],
"Semilla, reglas y crónica galáctica":["Seed, rules and galactic chronicle","Semente, regras e crônica galáctica","Зерно, правила и галактическая хроника"],
"Semilla, reglas y red interplanetaria":["Seed, rules and interplanetary network","Semente, regras e rede interplanetária","Зерно, правила и межпланетная сеть"],
"La semilla es fija":["The seed is fixed","A semente é fixa","Зерно фиксировано"],
"dentro de este universo":["within this universe","dentro deste universo","внутри этой вселенной"],
": no muta mientras juegas. Cambiarla —solo en Solitario y Creativo— cierra este universo y crea otro; en Historia ni se elige ni se busca, solo puedes abandonar el exilio y caer al azar en uno nuevo. Eres el dios de":
[": it does not change while you play. Changing it —only in Solo and Creative— closes this universe and creates another; in Story it is neither chosen nor sought, you can only abandon exile and fall at random into a new one. You are the god of",
 ": não muda enquanto você joga. Mudá-la —só em Solitário e Criativo— fecha este universo e cria outro; na História não se escolhe nem se busca, só dá para abandonar o exílio e cair ao acaso em um novo. Você é o deus de",
 ": оно не меняется, пока вы играете. Его смена — только в одиночном и творческом режимах — закрывает эту вселенную и создаёт новую; в «Истории» его не выбирают и не ищут, можно лишь покинуть изгнание и случайно упасть в новую. Вы — бог"],
"un solo planeta":["one single planet","um só planeta","одной планеты"],
": en tu mundo creas e intervienes; los demás evolucionan solos y solo puedes observarlos, copiar su tecnología con paciencia y defender el tuyo.":
[": in your world you create and intervene; the others evolve on their own and you can only observe them, patiently copy their technology and defend yours.",
 ": no seu mundo você cria e intervém; os demais evoluem sozinhos e você só pode observá-los, copiar sua tecnologia com paciência e defender o seu.",
 ": в своём мире вы создаёте и вмешиваетесь; остальные развиваются сами, и вы можете лишь наблюдать, терпеливо копировать их технологии и защищать свой."],
"Cerrar semilla y reglas":["Close seed and rules","Fechar semente e regras","Закрыть зерно и правила"],
"Semilla del sistema":["System seed","Semente do sistema","Зерно системы"],
"Semilla del sistema: escribe una para recrear ese sistema exacto":
["System seed: type one to recreate that exact system",
 "Semente do sistema: escreva uma para recriar esse sistema exato",
 "Зерно системы: введите его, чтобы воссоздать именно эту систему"],
"Ir":["Go","Ir","Перейти"],
"Recrear el sistema de esta semilla":["Recreate this seed's system","Recriar o sistema desta semente","Воссоздать систему этого зерна"],
"Copiar":["Copy","Copiar","Копировать"],
"Copiar la semilla":["Copy the seed","Copiar a semente","Копировать зерно"],
"Reglas cumplidas por esta semilla":["Rules met by this seed","Regras cumpridas por esta semente","Правила, выполненные этим зерном"],
"Etiquetas del sistema":["System labels","Rótulos do sistema","Подписи системы"],
"Planetas por órbita, del interior al exterior":
["Planets by orbit, from innermost to outermost",
 "Planetas por órbita, do interior ao exterior",
 "Планеты по орбитам, от внутренней к внешней"],
"Planeta seleccionado":["Selected planet","Planeta selecionado","Выбранная планета"],
"Detalle del planeta seleccionado":["Selected planet details","Detalhe do planeta selecionado","Детали выбранной планеты"],
"Crónica galáctica":["Galactic chronicle","Crônica galáctica","Галактическая хроника"],
"Informe breve de tu consejera":["Brief report from your advisor","Informe breve da sua conselheira","Краткий отчёт вашей советницы"],
"Red interplanetaria: especies, relaciones y proyectos conjuntos":
["Interplanetary network: species, relations and joint projects",
 "Rede interplanetária: espécies, relações e projetos conjuntos",
 "Межпланетная сеть: виды, отношения и совместные проекты"],
"Programa de observación, copia, minería y defensa":
["Observation, copying, mining and defense program",
 "Programa de observação, cópia, mineração e defesa",
 "Программа наблюдения, копирования, добычи и обороны"],
/* ---- Panel del mundo ---- */
"Controles del planeta":["Planet controls","Controles do planeta","Управление планетой"],
"El planeta":["The planet","O planeta","Планета"],
"Ajusta las leyes de tu único mundo. Todo reacciona solo: costas, biomas, cosechas y naciones. En un planeta ajeno estos controles se bloquean: solo observas.":
["Adjust the laws of your only world. Everything reacts on its own: coasts, biomes, harvests and nations. On someone else's planet these controls lock: you only observe.",
 "Ajuste as leis do seu único mundo. Tudo reage sozinho: costas, biomas, colheitas e nações. Em um planeta alheio esses controles travam: você só observa.",
 "Настраивайте законы вашего единственного мира. Всё реагирует само: берега, биомы, урожаи и нации. На чужой планете эти настройки заблокированы: вы только наблюдаете."],
"🔒 Las leyes del planeta (nivel del mar, temperatura y lluvias) duermen con tu resonancia: despiertan al despertar el planeta —7% de tierra verde o 6% de océano vivo—, junto a Lluvia. Hasta entonces solo tienes tus 3 habilidades.":
["🔒 The planet's laws (sea level, temperature and rainfall) sleep with your resonance: they wake when the planet wakes —7% green land or 6% living ocean—, together with Rain. Until then you only have your 3 abilities.",
 "🔒 As leis do planeta (nível do mar, temperatura e chuvas) dormem com sua ressonância: despertam ao despertar o planeta —7% de terra verde ou 6% de oceano vivo—, junto com Chuva. Até lá você só tem suas 3 habilidades.",
 "🔒 Законы планеты (уровень моря, температура и дожди) спят вместе с вашим резонансом: они проснутся, когда проснётся планета — 7% зелёной суши или 6% живого океана, — вместе с Дождём. До тех пор у вас только 3 способности."],
"Nivel del mar":["Sea level","Nível do mar","Уровень моря"],
"Sube el océano e inunda las costas, o baja el mar y une continentes.":
["Raise the ocean and flood the coasts, or lower the sea and join continents.",
 "Suba o oceano e inunde as costas, ou baixe o mar e una continentes.",
 "Поднимите океан и затопите берега или опустите море и соедините континенты."],
"Temperatura global":["Global temperature","Temperatura global","Глобальная температура"],
"Frío: crecen los casquetes polares. Calor: los desiertos avanzan.":
["Cold: polar caps grow. Heat: deserts advance.",
 "Frio: crescem as calotas polares. Calor: os desertos avançam.",
 "Холод: полярные шапки растут. Жара: пустыни наступают."],
"Lluvias":["Rainfall","Chuvas","Дожди"],
"Normal":["Normal","Normal","Норма"],
"Cuánta humedad reciben los continentes y cuántas tormentas nacen.":
["How much moisture the continents receive and how many storms are born.",
 "Quanta umidade os continentes recebem e quantas tempestades nascem.",
 "Сколько влаги получают континенты и сколько рождается штормов."],
"Mapa político y zonas urbanas":["Political map and urban zones","Mapa político e zonas urbanas","Политическая карта и городские зоны"],
"Todo el territorio de cada país va de su color, dividido por el tono de cada ciudad y con sus límites marcados, como en un atlas. Toca un territorio para ver su ficha completa: bandera, presidente, ciudadanos, tecnología y ejército.":
["Each country's whole territory takes its color, divided by each city's tone with marked borders, like an atlas. Tap a territory to see its full record: flag, president, citizens, technology and army.",
 "Todo o território de cada país vai da sua cor, dividido pelo tom de cada cidade e com seus limites marcados, como em um atlas. Toque um território para ver sua ficha completa: bandeira, presidente, cidadãos, tecnologia e exército.",
 "Вся территория каждой страны окрашена в её цвет, разделена оттенками городов и с отмеченными границами, как в атласе. Нажмите территорию, чтобы увидеть полную карточку: флаг, президент, граждане, технологии и армия."],
"Fronteras y zonas urbanas":["Borders and urban zones","Fronteiras e zonas urbanas","Границы и городские зоны"],
"Velocidad del día y la noche":["Day and night speed","Velocidade do dia e da noite","Скорость дня и ночи"],
"Qué tan rápido recorre el sol el planeta y cambian las rutinas.":
["How fast the sun crosses the planet and routines change.",
 "Quão rápido o sol percorre o planeta e as rotinas mudam.",
 "Как быстро солнце проходит над планетой и меняются распорядки."],
"Lento":["Slow","Lento","Медленно"],
"Rápido":["Fast","Rápido","Быстро"],
"Foto del planeta":["Planet photo","Foto do planeta","Фото планеты"],
"Nueva caída":["New fall","Nova queda","Новое падение"],
"En Historia: nueva caída al azar. En Solitario y Creativo sin universo nacido: preferencia al azar; con universo, empezar otro":
["In Story: new random fall. In Solo and Creative with no universe born: random preference; with a universe, start another",
 "Na História: nova queda ao acaso. Em Solitário e Criativo sem universo nascido: preferência ao acaso; com universo, começar outro",
 "В «Истории»: новое случайное падение. В одиночном и творческом без рождённой вселенной: случайное предпочтение; со вселенной — начать новую"],
"Clima y eventos":["Weather and events","Clima e eventos","Погода и события"],
"El cielo está tranquilo. Cuando nazcan huracanes, nevadas, guerras o accidentes de tráfico, aquí verás qué está pasando y a quién afecta.":
["The sky is calm. When hurricanes, snowfalls, wars or traffic accidents arise, here you will see what is happening and whom it affects.",
 "O céu está tranquilo. Quando nascerem furacões, nevascas, guerras ou acidentes de trânsito, aqui você verá o que está acontecendo e quem é afetado.",
 "Небо спокойно. Когда появятся ураганы, снегопады, войны или дорожные аварии, здесь вы увидите, что происходит и кого это затрагивает."],
"Ríos y agua dulce":["Rivers and fresh water","Rios e água doce","Реки и пресная вода"],
"Ríos, lagos y agua dulce de tu planeta":["Rivers, lakes and fresh water of your planet","Rios, lagos e água doce do seu planeta","Реки, озёра и пресная вода вашей планеты"],
"Los ríos nacen en las alturas, riegan su ribera fértil y desembocan en deltas; y tú creas los tuyos en Terreno con":
["Rivers are born in the heights, water their fertile banks and flow into deltas; and you create your own in Terrain with",
 "Os rios nascem nas alturas, regam sua margem fértil e deságuam em deltas; e você cria os seus em Terreno com",
 "Реки рождаются в горах, орошают плодородные берега и впадают в дельты; а свои вы создаёте в «Рельефе» с помощью"],
"Crear río":["Create river","Criar rio","Создать реку"],
"y":["and","e","и"],
"Crear lago":["Create lake","Criar lago","Создать озеро"],
", arrastrando sobre la tierra. Toca uno para ver su nombre.":
[", dragging over the land. Tap one to see its name.",
 ", arrastando sobre a terra. Toque um para ver seu nome.",
 ", проводя по суше. Нажмите на реку или озеро, чтобы увидеть название."],
"Guía · Lore y creación":["Guide · Lore and creation","Guia · Lore e criação","Гид · Лор и создание"],
"Guía: lore central, lista de tareas, crear vida, El Primero, taller de especies y códice":
["Guide: central lore, task list, create life, The First, species workshop and codex",
 "Guia: lore central, lista de tarefas, criar vida, O Primeiro, oficina de espécies e códice",
 "Гид: центральный лор, список задач, создание жизни, Первый, мастерская видов и кодекс"],
"Guía: lista de tareas, crear vida, El Primero, taller y códice":
["Guide: task list, create life, The First, workshop and codex",
 "Guia: lista de tarefas, criar vida, O Primeiro, oficina e códice",
 "Гид: список задач, создание жизни, Первый, мастерская и кодекс"],
"Qué hacer y en qué orden":["What to do and in what order","O que fazer e em que ordem","Что делать и в каком порядке"],
": tu historia, la lista de tareas, El Primero y tu apariencia. Los informes de Nara están en":
[": your story, the task list, The First and your appearance. Nara's reports are in",
 ": sua história, a lista de tarefas, O Primeiro e sua aparência. Os relatórios de Nara estão em",
 ": ваша история, список задач, Первый и ваша внешность. Отчёты Нары — в разделе"],
"Reportes de Nara":["Nara's reports","Relatórios de Nara","Отчёты Нары"],
"Reportes de Nara: informes, mensajes, encargos e inversión por sectores":
["Nara's reports: briefings, messages, errands and investment by sector",
 "Relatórios de Nara: informes, mensagens, missões e investimento por setores",
 "Отчёты Нары: сводки, сообщения, поручения и инвестиции по отраслям"],
"Reportes de Nara: informes, mensajes, encargos e inversión":
["Nara's reports: briefings, messages, errands and investment",
 "Relatórios de Nara: informes, mensagens, missões e investimento",
 "Отчёты Нары: сводки, сообщения, поручения и инвестиции"],
"Nara, tu consejera":["Nara, your advisor","Nara, sua conselheira","Нара, ваша советница"],
", te cuenta cómo va tu planeta y en qué":[", tells you how your planet is doing and which sector to",", conta como vai seu planeta e em que setor","рассказывает, как дела у вашей планеты и в какую отрасль"],
"sector invertir":["invest in","investir","вкладывать"],
". Qué hacer paso a paso está en":[". What to do step by step is in",". O que fazer passo a passo está em",". Что делать шаг за шагом — в разделе"],
"Oraciones de tu pueblo: pedidos exactos, tu decisión e historial":
["Your people's prayers: exact requests, your decision and history",
 "Orações do seu povo: pedidos exatos, sua decisão e histórico",
 "Молитвы вашего народа: точные просьбы, ваше решение и история"],
"Especies, fe y civilización":["Species, faith and civilization","Espécies, fé e civilização","Виды, вера и цивилизация"],
"Senda de la Vida: evolución guiada, especies, fe y civilización":
["Path of Life: guided evolution, species, faith and civilization",
 "Senda da Vida: evolução guiada, espécies, fé e civilização",
 "Путь Жизни: направляемая эволюция, виды, вера и цивилизация"],
"La":["The","A",""],
"Senda de la Vida":["Path of Life","Senda da Vida","Путь Жизни"],
"es tu sistema de evolución y civilización: cuida el equilibrio del ecosistema, guía a tu especie con":
["is your evolution and civilization system: care for the ecosystem's balance, guide your species with",
 "é seu sistema de evolução e civilização: cuide do equilíbrio do ecossistema, guie sua espécie com",
 "— ваша система эволюции и цивилизации: берегите равновесие экосистемы, ведите свой вид с помощью"],
"Memoria genética":["Genetic memory","Memória genética","Генетическая память"],
"e inspira una":["and inspire a","e inspire uma","и вдохновите"],
"doctrina":["doctrine","doutrina","доктрину"],
"a tus naciones. Invierte tu":["in your nations. Invest your","nas suas nações. Invista sua","свои нации. Вкладывайте свою"],
"fe":["faith","fé","веру"],
"y los":["and the","e os","и"],
"fondos":["funds","fundos","средства"],
"de tu civilización para avanzar hacia el":["of your civilization to advance toward","da sua civilização para avançar rumo ao","вашей цивилизации, чтобы продвигаться к"],
"Edades de la civilización: de la Edad de Piedra a la futurista, con requisitos, inteligencia y sabiduría":
["Civilization ages: from the Stone Age to the futuristic, with requirements, intelligence and wisdom",
 "Idades da civilização: da Idade da Pedra à futurista, com requisitos, inteligência e sabedoria",
 "Эпохи цивилизации: от каменного века до футуристической, с требованиями, интеллектом и мудростью"],
"Senda de la Vida: equilibrio del ecosistema, Memoria genética, ramas evolutivas y doctrina de civilización":
["Path of Life: ecosystem balance, Genetic memory, evolutionary branches and civilization doctrine",
 "Senda da Vida: equilíbrio do ecossistema, Memória genética, ramos evolutivos e doutrina de civilização",
 "Путь Жизни: равновесие экосистемы, генетическая память, ветви эволюции и доктрина цивилизации"],
"Tu balanza moral: la fe se gana esforzándote en ser bueno o malo":
["Your moral balance: faith is earned by striving to be good or evil",
 "Sua balança moral: a fé se ganha esforçando-se em ser bom ou mau",
 "Ваш нравственный баланс: вера зарабатывается стремлением быть добрым или злым"],
"Invasiones alienígenas: riesgo, el Destructor de otra galaxia y la batalla de cinco minutos":
["Alien invasions: risk, the Destroyer from another galaxy and the five-minute battle",
 "Invasões alienígenas: risco, o Destruidor de outra galáxia e a batalha de cinco minutos",
 "Инопланетные вторжения: риск, Разрушитель из другой галактики и пятиминутная битва"],
"Economía de fe e inversiones divinas":["Faith economy and divine investments","Economia de fé e investimentos divinos","Экономика веры и божественные инвестиции"],
"Programa de observación, copia tecnológica, minería espacial y defensa":
["Observation, technology copying, space mining and defense program",
 "Programa de observação, cópia tecnológica, mineração espacial e defesa",
 "Программа наблюдения, копирования технологий, космической добычи и обороны"],
"Biomas de tu planeta y catálogo de fauna pixel: gallinas, patos, vacas, ovejas y demás especies, su hábitat y su uso":
["Your planet's biomes and pixel fauna catalog: chickens, ducks, cows, sheep and other species, their habitat and use",
 "Biomas do seu planeta e catálogo de fauna pixel: galinhas, patos, vacas, ovelhas e demais espécies, seu habitat e uso",
 "Биомы вашей планеты и каталог пиксельной фауны: куры, утки, коровы, овцы и другие виды, их среда и польза"],
"Personas y criaturas pixel: formas de criatura y cada oficio con su uniforme y herramienta, de ladrones a médicos y bomberos":
["Pixel people and creatures: creature shapes and every trade with its uniform and tool, from thieves to doctors and firefighters",
 "Pessoas e criaturas pixel: formas de criatura e cada ofício com seu uniforme e ferramenta, de ladrões a médicos e bombeiros",
 "Пиксельные люди и существа: формы существ и каждое ремесло с формой и инструментом, от воров до врачей и пожарных"],
"Sin personajes todavía":["No characters yet","Sem personagens ainda","Персонажей пока нет"],
"Siembra vida en tierra y océano. Cuando nazca la primera criatura, aquí podrás seguir al individuo más evolucionado del planeta.":
["Seed life on land and ocean. When the first creature is born, here you can follow the most evolved individual on the planet.",
 "Semeie vida na terra e no oceano. Quando nascer a primeira criatura, aqui você poderá seguir o indivíduo mais evoluído do planeta.",
 "Посейте жизнь на суше и в океане. Когда родится первое существо, здесь можно будет следить за самым развитым индивидом планеты."],
"Seguir al más evolucionado":["Follow the most evolved","Seguir o mais evoluído","Следовать за самым развитым"],
"Naciones, líderes y prosperidad":["Nations, leaders and prosperity","Nações, líderes e prosperidade","Нации, лидеры и процветание"],
"Naciones del mundo":["Nations of the world","Nações do mundo","Нации мира"],
"Tus naciones se gobiernan solas y prosperan desde sus":
["Your nations govern themselves and prosper from their",
 "Suas nações se governam sozinhas e prosperam a partir dos seus",
 "Ваши нации управляют собой сами и процветают благодаря своим"],
"individuos":["individuals","indivíduos","индивидам"],
": familias, salud, educación, empleo y negocios familiares. Cada país tiene":
[": families, health, education, jobs and family businesses. Each country has its own",
 ": famílias, saúde, educação, emprego e negócios familiares. Cada país tem",
 ": семьи, здоровье, образование, работа и семейный бизнес. У каждой страны свои"],
"color y bandera propios":["color and flag","cor e bandeira próprios","цвет и флаг"],
"y todo su territorio se pinta de ese color, dividido por el tono de cada ciudad. Toca un territorio en el planeta o pulsa":
["and its whole territory is painted that color, divided by each city's tone. Tap a territory on the planet or press",
 "e todo seu território se pinta dessa cor, dividido pelo tom de cada cidade. Toque um território no planeta ou aperte",
 "и вся её территория окрашена в этот цвет, разделена оттенками городов. Нажмите территорию на планете или кнопку"],
"Ficha":["Record","Ficha","Карточка"],
"para ver presidente, ciudadanos, tecnología y ejército. Cada ciudad":
["to see president, citizens, technology and army. Each city",
 "para ver presidente, cidadãos, tecnologia e exército. Cada cidade",
 "чтобы увидеть президента, граждан, технологии и армию. Каждый город"],
"se expande sobre el terreno por niveles":["expands over the terrain in levels","se expande sobre o terreno por níveis","расширяется по местности уровнями"],
": los barrios nuevos llenan el suelo recién reclamado y la franja pálida y punteada es la expansión en curso. Al llegar a la última edad, un mensaje avisa que está al":
[": new neighborhoods fill the newly claimed ground and the pale dotted strip is the ongoing expansion. On reaching the last age, a message says it is at the",
 ": os bairros novos enchem o solo recém-reivindicado e a faixa pálida e pontilhada é a expansão em curso. Ao chegar à última idade, uma mensagem avisa que está no",
 ": новые районы заполняют только что занятую землю, а бледная пунктирная полоса — текущее расширение. По достижении последней эпохи сообщение скажет, что город на"],
"nivel máximo de evolución":["maximum evolution level","nível máximo de evolução","максимальном уровне эволюции"],
"Colores de zona del territorio urbano":["Urban territory zone colors","Cores de zona do território urbano","Цвета зон городской территории"],
"Centro cívico":["Civic center","Centro cívico","Гражданский центр"],
"Comercio":["Commerce","Comércio","Торговля"],
"Vivienda":["Housing","Moradia","Жильё"],
"Industria":["Industry","Indústria","Промышленность"],
"Parques":["Parks","Parques","Парки"],
"En expansión":["Expanding","Em expansão","Расширяется"],
"Aún no hay naciones. Siembra vida y espera la evolución, o crea habitantes con tus poderes: elegirán líder, oficio y territorio por sí mismos.":
["There are no nations yet. Seed life and wait for evolution, or create inhabitants with your powers: they will choose leader, trade and territory on their own.",
 "Ainda não há nações. Semeie vida e espere a evolução, ou crie habitantes com seus poderes: escolherão líder, ofício e território por si mesmos.",
 "Наций пока нет. Посейте жизнь и ждите эволюции или создайте жителей своими силами: они сами выберут лидера, ремесло и территорию."],
"Capítulos y tecnología":["Chapters and technology","Capítulos e tecnologia","Главы и технологии"],
"Capítulos con objetivos y árbol de tecnología":["Chapters with goals and technology tree","Capítulos com objetivos e árvore de tecnologia","Главы с целями и дерево технологий"],
"Capítulos con objetivos y árbol de tecnología (C)":["Chapters with goals and technology tree (C)","Capítulos com objetivos e árvore de tecnologia (C)","Главы с целями и дерево технологий (C)"],
"Tu camino a casa en":["Your way home in","Seu caminho para casa em","Ваш путь домой в"],
"seis capítulos":["six chapters","seis capítulos","шести главах"],
", con objetivos claros, tu progreso y la recompensa de cada uno. La rama de":
[", with clear goals, your progress and each one's reward. The branch of",
 ", com objetivos claros, seu progresso e a recompensa de cada um. O ramo de",
 ", с ясными целями, вашим прогрессом и наградой за каждую. Ветвь"],
"Inteligencia y Sabiduría":["Intelligence and Wisdom","Inteligência e Sabedoria","Интеллекта и Мудрости"],
"muestra cada habilidad, su puerta (población, obras y dinero producido por tus naciones) y qué se ve en el mundo al aprenderla: nadie llega al espacio ni a los autos voladores sin desbloquearlos. En Solitario no hay capítulos: el árbol y los hitos acompañan a tu ritmo.":
["shows each ability, its gate (population, works and money produced by your nations) and what appears in the world when learned: nobody reaches space or flying cars without unlocking them. In Solo there are no chapters: the tree and milestones follow your pace.",
 "mostra cada habilidade, sua porta (população, obras e dinheiro produzido pelas suas nações) e o que se vê no mundo ao aprendê-la: ninguém chega ao espaço nem aos carros voadores sem desbloqueá-los. Em Solitário não há capítulos: a árvore e os marcos acompanham seu ritmo.",
 "показывает каждую способность, её порог (население, постройки и деньги, произведённые вашими нациями) и что появляется в мире при её изучении: никто не выйдет в космос и не получит летающие машины без разблокировки. В одиночном режиме глав нет: дерево и вехи идут в вашем темпе."],
"Crónica del mundo":["Chronicle of the world","Crônica do mundo","Хроника мира"],
"La historia de tu planeta, año a año: eras, elecciones, guerras, desastres y milagros.":
["Your planet's history, year by year: eras, elections, wars, disasters and miracles.",
 "A história do seu planeta, ano a ano: eras, eleições, guerras, desastres e milagres.",
 "История вашей планеты по годам: эры, выборы, войны, катастрофы и чудеса."],
/* ---- Opciones ---- */
"Ajusta gráficos, controles e interfaz a tu dispositivo. La calidad automática mide el rendimiento y se adapta sola para que el planeta nunca se trabe.":
["Adjust graphics, controls and interface to your device. Automatic quality measures performance and adapts on its own so the planet never stutters.",
 "Ajuste gráficos, controles e interface ao seu dispositivo. A qualidade automática mede o desempenho e se adapta sozinha para o planeta nunca travar.",
 "Настройте графику, управление и интерфейс под ваше устройство. Автоматическое качество измеряет производительность и само подстраивается, чтобы планета никогда не тормозила."],
"Gráficos y rendimiento":["Graphics and performance","Gráficos e desempenho","Графика и производительность"],
"Calidad gráfica":["Graphics quality","Qualidade gráfica","Качество графики"],
"Automática: el juego elige según tu dispositivo y ajusta resolución dinámica, sombras, texturas y LOD de ciudades y personajes en vivo si los FPS bajan. De lejos ves mancha urbana e impostores; de cerca, edificios, autos en su carril y seres 2D pequeños, en proporción a la ciudad.":
["Automatic: the game chooses based on your device and adjusts dynamic resolution, shadows, textures and city/character LOD live if FPS drops. From afar you see urban sprawl and impostors; up close, buildings, cars in their lanes and small 2D beings, in proportion to the city.",
 "Automática: o jogo escolhe conforme seu dispositivo e ajusta resolução dinâmica, sombras, texturas e LOD de cidades e personagens ao vivo se os FPS caírem. De longe você vê mancha urbana e impostores; de perto, edifícios, carros em sua faixa e seres 2D pequenos, em proporção à cidade.",
 "Автоматически: игра выбирает по вашему устройству и на лету настраивает динамическое разрешение, тени, текстуры и LOD городов и персонажей, если FPS падает. Издали видна городская застройка и импостеры; вблизи — здания, машины по полосам и маленькие 2D-существа, соразмерные городу."],
"Auto":["Auto","Auto","Авто"],
"Alta":["High","Alta","Высокое"],
"Media":["Medium","Média","Среднее"],
"Baja":["Low","Baixa","Низкое"],
"Ahorro":["Saver","Economia","Экономия"],
"Rendimiento actual":["Current performance","Desempenho atual","Текущая производительность"],
"Rendimiento":["Performance","Desempenho","Производительность"],
"Calidad efectiva":["Effective quality","Qualidade efetiva","Действующее качество"],
"Automática":["Automatic","Automática","Автоматически"],
"Resolución":["Resolution","Resolução","Разрешение"],
"Textura · Sombras":["Texture · Shadows","Textura · Sombras","Текстура · тени"],
"LOD urbano":["Urban LOD","LOD urbano","Городской LOD"],
"Escala de render":["Render scale","Escala de render","Масштаб рендера"],
"100% dinámica":["100% dynamic","100% dinâmica","100% динамически"],
"Draw calls":["Draw calls","Draw calls","Вызовы отрисовки"],
"Triángulos":["Triangles","Triângulos","Треугольники"],
"Instancias vivas":["Live instances","Instâncias vivas","Живые экземпляры"],
"Seres 2D · LOD":["2D beings · LOD","Seres 2D · LOD","2D-существа · LOD"],
"Memoria GPU · JS":["GPU · JS memory","Memória GPU · JS","Память GPU · JS"],
"Benchmark del dispositivo":["Device benchmark","Benchmark do dispositivo","Бенчмарк устройства"],
"Mide 10 segundos de juego real: FPS, draw calls, triángulos, instancias, personajes activos y memoria. Al empezar se cierra Opciones para medir sin el panel encima. Ciudades, autos y seres 2D se generan e instancian dentro del juego; de cerca, piezas seleccionadas de modelos open source CC0 por edad se cargan una vez y también se instancian, con la arquitectura procedural mandando de lejos.":
["Measures 10 seconds of real gameplay: FPS, draw calls, triangles, instances, active characters and memory. When it starts, Settings closes to measure without the panel on top. Cities, cars and 2D beings are generated and instanced inside the game; up close, selected pieces of CC0 open-source models by age load once and are also instanced, with procedural architecture ruling from afar.",
 "Mede 10 segundos de jogo real: FPS, draw calls, triângulos, instâncias, personagens ativos e memória. Ao começar, Opções se fecha para medir sem o painel por cima. Cidades, carros e seres 2D são gerados e instanciados dentro do jogo; de perto, peças selecionadas de modelos open source CC0 por idade carregam uma vez e também são instanciadas, com a arquitetura procedural mandando de longe.",
 "Измеряет 10 секунд настоящей игры: FPS, вызовы отрисовки, треугольники, экземпляры, активных персонажей и память. При старте настройки закрываются, чтобы измерять без панели сверху. Города, машины и 2D-существа генерируются и инстансируются внутри игры; вблизи выбранные детали открытых CC0-моделей по эпохам загружаются один раз и тоже инстансируются, а издали правит процедурная архитектура."],
"Medir 10 s":["Measure 10 s","Medir 10 s","Измерить 10 с"],
"Copiar informe":["Copy report","Copiar informe","Копировать отчёт"],
"Informe del benchmark":["Benchmark report","Informe do benchmark","Отчёт бенчмарка"],
"Textura del planeta":["Planet texture","Textura do planeta","Текстура планеты"],
"Resolución del mapa mundial que se ve desde lejos. 4K es lo más nítido; 1K repinta mucho más rápido al moldear.":
["Resolution of the world map seen from afar. 4K is sharpest; 1K repaints much faster while shaping.",
 "Resolução do mapa mundial visto de longe. 4K é o mais nítido; 1K repinta muito mais rápido ao moldar.",
 "Разрешение карты мира, видимой издали. 4K — самое чёткое; 1K перерисовывается гораздо быстрее при лепке."],
"Sombras en tiempo real":["Real-time shadows","Sombras em tempo real","Тени в реальном времени"],
"Árboles, edificios y criaturas proyectan sombra al acercarte. En calidad automática pueden pausarse si el dispositivo va justo.":
["Trees, buildings and creatures cast shadows as you zoom in. On automatic quality they may pause if the device is struggling.",
 "Árvores, edifícios e criaturas projetam sombra ao aproximar. Em qualidade automática podem pausar se o dispositivo estiver no limite.",
 "Деревья, здания и существа отбрасывают тени при приближении. При автоматическом качестве они могут ставиться на паузу, если устройству тяжело."],
"Nubes":["Clouds","Nuvens","Облака"],
"Dos capas de nubes que se retiran al bajar a la superficie.":
["Two cloud layers that pull back as you descend to the surface.",
 "Duas camadas de nuvens que se retiram ao descer à superfície.",
 "Два слоя облаков, которые расступаются при спуске к поверхности."],
"Etiquetas de ciudades":["City labels","Rótulos de cidades","Подписи городов"],
"Nombres flotantes sobre las ciudades en la vista regional.":
["Floating names over cities in the regional view.",
 "Nomes flutuantes sobre as cidades na vista regional.",
 "Плавающие названия над городами в региональном виде."],
"Minimapa":["Minimap","Minimapa","Мини-карта"],
"Mapa plano para volar a cualquier punto del planeta tocándolo.":
["Flat map to fly to any point on the planet by tapping it.",
 "Mapa plano para voar a qualquer ponto do planeta tocando nele.",
 "Плоская карта, чтобы лететь в любую точку планеты нажатием."],
"Mostrar FPS":["Show FPS","Mostrar FPS","Показывать FPS"],
"Contador de fotogramas y calidad efectiva sobre el planeta.":
["Frame counter and effective quality over the planet.",
 "Contador de quadros e qualidade efetiva sobre o planeta.",
 "Счётчик кадров и действующее качество над планетой."],
"Controles":["Controls","Controles","Управление"],
"Pincel adaptativo al zoom":["Zoom-adaptive brush","Pincel adaptativo ao zoom","Кисть, адаптирующаяся к масштабу"],
"El pincel se hace fino al acercarte y amplio de lejos, para pintar continentes y detalles con el mismo gesto.":
["The brush gets fine as you zoom in and wide from afar, to paint continents and details with the same gesture.",
 "O pincel fica fino ao aproximar e amplo de longe, para pintar continentes e detalhes com o mesmo gesto.",
 "Кисть становится тонкой при приближении и широкой издали, чтобы одним жестом рисовать континенты и детали."],
"El planeta gira solo cuando no lo estás tocando.":
["The planet rotates on its own when you are not touching it.",
 "O planeta gira sozinho quando você não o está tocando.",
 "Планета вращается сама, когда вы её не трогаете."],
"Invertir giro":["Invert rotation","Inverter giro","Инвертировать вращение"],
"Invierte la dirección al arrastrar para girar el planeta.":
["Inverts the drag direction when rotating the planet.",
 "Inverte a direção ao arrastar para girar o planeta.",
 "Меняет направление перетаскивания при вращении планеты."],
"Sensibilidad de giro":["Rotation sensitivity","Sensibilidade de giro","Чувствительность вращения"],
"Cuánto gira el planeta con cada arrastre.":
["How much the planet rotates with each drag.",
 "Quanto o planeta gira com cada arrasto.",
 "Насколько планета поворачивается при каждом перетаскивании."],
"Sensibilidad de zoom":["Zoom sensitivity","Sensibilidade de zoom","Чувствительность масштаба"],
"Velocidad de la rueda, el pellizco y los botones de zoom.":
["Speed of the wheel, pinch and zoom buttons.",
 "Velocidade da roda, da pinça e dos botões de zoom.",
 "Скорость колеса, щипка и кнопок масштаба."],
"Vibración":["Vibration","Vibração","Вибрация"],
"Respuesta háptica al usar poderes e impactos, en dispositivos compatibles.":
["Haptic feedback when using powers and on impacts, on compatible devices.",
 "Resposta háptica ao usar poderes e impactos, em dispositivos compatíveis.",
 "Тактильный отклик при использовании сил и ударах на совместимых устройствах."],
"Sonido y mundo":["Sound and world","Som e mundo","Звук и мир"],
"Efectos de poderes, eras, tormentas e impactos.":
["Effects for powers, eras, storms and impacts.",
 "Efeitos de poderes, eras, tempestades e impactos.",
 "Эффекты сил, эр, штормов и ударов."],
"Volumen":["Volume","Volume","Громкость"],
"Nivel general de los efectos.":["Overall effects level.","Nível geral dos efeitos.","Общий уровень эффектов."],
"Música relajante":["Relaxing music","Música relaxante","Расслабляющая музыка"],
"«El Umbral en calma»: piano suave y acordes cálidos que respiran con tu planeta, sin prisa. Suena desde tu primer toque.":
["“The Threshold at Rest”: soft piano and warm chords that breathe with your planet, unhurried. It plays from your first touch.",
 "«O Umbral em calma»: piano suave e acordes quentes que respiram com seu planeta, sem pressa. Toca desde seu primeiro toque.",
 "«Порог в покое»: мягкое пианино и тёплые аккорды, дышащие вместе с вашей планетой, без спешки. Звучит с первого касания."],
"Volumen de la música":["Music volume","Volume da música","Громкость музыки"],
"Qué tan presente se escucha la música bajo los efectos.":
["How present the music sounds beneath the effects.",
 "Quão presente a música soa sob os efeitos.",
 "Насколько заметно музыка звучит под эффектами."],
"Pausa automática":["Auto-pause","Pausa automática","Автопауза"],
"El tiempo se detiene cuando cambias de aplicación o de pestaña, y continúa al volver.":
["Time stops when you switch app or tab, and continues when you return.",
 "O tempo para quando você muda de aplicativo ou aba, e continua ao voltar.",
 "Время останавливается, когда вы переключаете приложение или вкладку, и продолжается при возвращении."],
"Avisos en pantalla":["On-screen notices","Avisos na tela","Экранные уведомления"],
"Solo importantes: desbloqueos, capítulos y alertas; lo rutinario queda en Reportes y la Crónica sin tapar el planeta. Todos: también clima menor e inventos, de uno en uno. Casi ninguno: solo alertas y la respuesta a tus toques.":
["Only important ones: unlocks, chapters and alerts; routine things stay in Reports and the Chronicle without covering the planet. All: also minor weather and inventions, one at a time. Almost none: only alerts and responses to your taps.",
 "Só importantes: desbloqueios, capítulos e alertas; o rotineiro fica em Relatórios e na Crônica sem tapar o planeta. Todos: também clima menor e invenções, um de cada vez. Quase nenhum: só alertas e a resposta aos seus toques.",
 "Только важные: разблокировки, главы и тревоги; рутина остаётся в отчётах и хронике, не закрывая планету. Все: также мелкая погода и изобретения, по одному. Почти никакие: только тревоги и отклик на ваши нажатия."],
"Solo importantes":["Only important","Só importantes","Только важные"],
"Todos":["All","Todos","Все"],
"Casi ninguno":["Almost none","Quase nenhum","Почти никакие"],
"Tamaño de la interfaz":["Interface size","Tamanho da interface","Размер интерфейса"],
"Texto y controles más compactos o más grandes, según tu pantalla y tu vista.":
["More compact or larger text and controls, depending on your screen and eyesight.",
 "Texto e controles mais compactos ou maiores, conforme sua tela e sua vista.",
 "Более компактный или крупный текст и элементы управления, в зависимости от экрана и зрения."],
"Compacta":["Compact","Compacta","Компактный"],
"Grande":["Large","Grande","Крупный"],
"Reducir movimiento":["Reduce motion","Reduzir movimento","Уменьшить движение"],
"Sin inercia al girar, sin sacudidas de cámara y animaciones mínimas.":
["No rotation inertia, no camera shakes and minimal animations.",
 "Sem inércia ao girar, sem tremidas de câmera e animações mínimas.",
 "Без инерции вращения, без тряски камеры и с минимальными анимациями."],
"Confirmar antes de crear otro universo":["Confirm before creating another universe","Confirmar antes de criar outro universo","Подтверждать перед созданием новой вселенной"],
"Evita cerrar tu universo —o cambiar tu preferencia antes de que nazca— por un toque accidental. La semilla no muta dentro de un universo.":
["Avoids closing your universe —or changing your preference before it is born— with an accidental tap. The seed does not change within a universe.",
 "Evita fechar seu universo —ou mudar sua preferência antes de nascer— por um toque acidental. A semente não muda dentro de um universo.",
 "Защищает от случайного закрытия вашей вселенной — или смены предпочтения до её рождения — одним касанием. Зерно не меняется внутри вселенной."],
"Pantalla completa":["Fullscreen","Tela cheia","Полный экран"],
"El planeta ocupando toda la pantalla, en vertical u horizontal: tú eliges cómo sostener el celular. El juego se adapta a tu mano, no al revés.":
["The planet filling the whole screen, portrait or landscape: you choose how to hold your phone. The game adapts to your hand, not the other way around.",
 "O planeta ocupando toda a tela, na vertical ou horizontal: você escolhe como segurar o celular. O jogo se adapta à sua mão, não o contrário.",
 "Планета во весь экран, вертикально или горизонтально: вы выбираете, как держать телефон. Игра подстраивается под вашу руку, а не наоборот."],
"Activar":["Enable","Ativar","Включить"],
"Tu universo":["Your universe","Seu universo","Ваша вселенная"],
"Universo privado conectable":["Private connectable universe","Universo privado conectável","Частная подключаемая вселенная"],
"Tu universo es tuyo: tu semilla, tus civilizaciones y tu historia, sin compartir mundo con nadie. Es":
["Your universe is yours: your seed, your civilizations and your history, sharing a world with no one. It is",
 "Seu universo é seu: sua semente, suas civilizações e sua história, sem compartilhar mundo com ninguém. É",
 "Ваша вселенная — ваша: ваше зерно, ваши цивилизации и ваша история, без совместного мира с кем-либо. Она"],
"conectable":["connectable","conectável","подключаемая"],
": cuando llegue la versión con servidor podrás descubrir universos de otros exiliados, visitarlos, comerciar o luchar, sin dejar de tener el tuyo. Creativo ∞ queda sellado para siempre: nada suyo se conecta ni pasa a otro universo, sería trampa.":
[": when the server version arrives you will be able to discover other exiles' universes, visit them, trade or fight, without giving up your own. Creative ∞ stays sealed forever: nothing of it connects or passes to another universe, that would be cheating.",
 ": quando chegar a versão com servidor você poderá descobrir universos de outros exilados, visitá-los, comerciar ou lutar, sem deixar de ter o seu. Criativo ∞ fica selado para sempre: nada dele se conecta nem passa a outro universo, seria trapaça.",
 ": когда появится серверная версия, вы сможете открывать вселенные других изгнанников, посещать их, торговать или сражаться, не теряя свою. Творческий ∞ навсегда запечатан: ничего из него не подключается и не переходит в другую вселенную — это было бы читерством."],
"Permitir conexiones":["Allow connections","Permitir conexões","Разрешить подключения"],
"Permitir conexiones con otros universos":["Allow connections with other universes","Permitir conexões com outros universos","Разрешить подключения к другим вселенным"],
"Tu universo aceptará conexiones cuando exista el servidor. Apágalo y quedará sellado: nadie podrá descubrirlo ni visitarlo.":
["Your universe will accept connections when the server exists. Turn it off and it stays sealed: nobody will be able to discover or visit it.",
 "Seu universo aceitará conexões quando existir o servidor. Desligue e ficará selado: ninguém poderá descobri-lo nem visitá-lo.",
 "Ваша вселенная будет принимать подключения, когда появится сервер. Выключите — и она останется запечатанной: никто не сможет её открыть или посетить."],
"Ritmo del tiempo":["Pace of time","Ritmo do tempo","Темп времени"],
"Ritmo del tiempo del universo":["Universe time pace","Ritmo do tempo do universo","Темп времени вселенной"],
"Cuánto tiempo simulado pasa en tu universo mientras no estás. Al importar tu partida descargada, el tiempo real transcurrido se convierte a este ritmo y tu mundo amanece avanzado, con su informe en Reportes. Con el servidor, este mismo ritmo mandará sin descargar nada.":
["How much simulated time passes in your universe while you are away. When you import your downloaded game, the real elapsed time converts at this pace and your world wakes up advanced, with its report in Reports. With the server, this same pace will rule without downloading anything.",
 "Quanto tempo simulado passa no seu universo enquanto você não está. Ao importar sua partida baixada, o tempo real transcorrido se converte neste ritmo e seu mundo amanhece avançado, com seu informe em Relatórios. Com o servidor, este mesmo ritmo mandará sem baixar nada.",
 "Сколько симулированного времени проходит в вашей вселенной, пока вас нет. При импорте скачанной игры реальное прошедшее время пересчитывается по этому темпу, и ваш мир просыпается продвинувшимся, с отчётом в разделе отчётов. С сервером тот же темп будет действовать без скачиваний."],
"Sin avance":["No advance","Sem avanço","Без продвижения"],
"Tranquilo":["Calm","Tranquilo","Спокойный"],
"Recomendado":["Recommended","Recomendado","Рекомендуемый"],
"Acelerado":["Accelerated","Acelerado","Ускоренный"],
"En esta versión el avance se aplica al importar la partida; el servidor que mantendrá vivo tu universo aunque cierres el navegador es la siguiente fase. Aquí no se simulan otros jugadores como si fueran reales.":
["In this version the advance applies when importing the game; the server that will keep your universe alive even if you close the browser is the next phase. No other players are simulated here as if they were real.",
 "Nesta versão o avanço se aplica ao importar a partida; o servidor que manterá seu universo vivo mesmo se fechar o navegador é a próxima fase. Aqui não se simulam outros jogadores como se fossem reais.",
 "В этой версии продвижение применяется при импорте игры; сервер, который будет держать вашу вселенную живой, даже если вы закроете браузер, — следующий этап. Другие игроки здесь не имитируются как настоящие."],
"Partida larga · guardado":["Long game · saving","Partida longa · salvamento","Долгая игра · сохранение"],
"Guardar y continuar otro día":["Save and continue another day","Salvar e continuar outro dia","Сохранить и продолжить в другой день"],
"Guardado automático de sesión cada 5 minutos. Descarga la partida para continuarla días o semanas después.":
["Automatic session save every 5 minutes. Download the game to continue it days or weeks later.",
 "Salvamento automático de sessão a cada 5 minutos. Baixe a partida para continuá-la dias ou semanas depois.",
 "Автоматическое сохранение сессии каждые 5 минут. Скачайте игру, чтобы продолжить через дни или недели."],
"Descargar partida":["Download game","Baixar partida","Скачать игру"],
"Importar partida":["Import game","Importar partida","Импортировать игру"],
"Importar archivo de partida":["Import game file","Importar arquivo de partida","Импортировать файл игры"],
"Restablecer opciones":["Reset settings","Restabelecer opções","Сбросить настройки"],
/* ---- Confirmación y ayuda (titulares) ---- */
"¿Crear un planeta nuevo?":["Create a new planet?","Criar um planeta novo?","Создать новую планету?"],
"Tu mundo actual, con sus especies, naciones e historia, se perderá.":
["Your current world, with its species, nations and history, will be lost.",
 "Seu mundo atual, com suas espécies, nações e história, se perderá.",
 "Ваш текущий мир с его видами, нациями и историей будет потерян."],
"Seguir en mi mundo":["Stay in my world","Seguir no meu mundo","Остаться в моём мире"],
"Sí, crear otro":["Yes, create another","Sim, criar outro","Да, создать другую"],
"0. El lore en una frase":["0. The lore in one sentence","0. O lore em uma frase","0. Лор в одном предложении"],
"Leer el lore central":["Read the central lore","Ler o lore central","Читать центральный лор"],
"▶ Cinemática · 15 s":["▶ Cinematic · 15 s","▶ Cinemática · 15 s","▶ Ролик · 15 с"],
"1. Moldea los continentes":["1. Shape the continents","1. Molde os continentes","1. Лепите континенты"],
"2. Dale vida y suelta el control":["2. Give it life and let go of control","2. Dê vida e solte o controle","2. Дайте жизнь и отпустите контроль"],
"3. De la tribu a la nación":["3. From tribe to nation","3. Da tribo à nação","3. От племени к нации"],
"4. Un dios, un planeta":["4. One god, one planet","4. Um deus, um planeta","4. Один бог, одна планета"],
"5. Economía y tienda: ventajas que se notan":["5. Economy and shop: advantages you can feel","5. Economia e loja: vantagens que se notam","5. Экономика и магазин: ощутимые преимущества"],
"6. Observar, copiar, minar y defenderte":["6. Observe, copy, mine and defend yourself","6. Observar, copiar, minerar e defender-se","6. Наблюдать, копировать, добывать и защищаться"],
"7. Sistema interplanetario y clima":["7. Interplanetary system and weather","7. Sistema interplanetário e clima","7. Межпланетная система и погода"],
"8. Guía y Reportes, separados":["8. Guide and Reports, separate","8. Guia e Relatórios, separados","8. Гид и отчёты — отдельно"],
"9. Tus seres y El Primero":["9. Your beings and The First","9. Seus seres e O Primeiro","9. Ваши существа и Первый"],
"10. Ciudades que se cuidan solas":["10. Cities that take care of themselves","10. Cidades que se cuidam sozinhas","10. Города, которые заботятся о себе сами"],
"11. Individuos, familias e historia":["11. Individuals, families and history","11. Indivíduos, famílias e história","11. Индивиды, семьи и история"],
"12. Modos, semilla y tu universo":["12. Modes, seed and your universe","12. Modos, semente e seu universo","12. Режимы, зерно и ваша вселенная"],
"Gestos y controles":["Gestures and controls","Gestos e controles","Жесты и управление"],
"Atajos de teclado (PC)":["Keyboard shortcuts (PC)","Atalhos de teclado (PC)","Горячие клавиши (ПК)"],
"Rendimiento":["Performance","Desempenho","Производительность"],
/* ---- Poderes ---- */
"Terreno":["Terrain","Terreno","Рельеф"],
"Vida":["Life","Vida","Жизнь"],
"Clima":["Weather","Clima","Погода"],
"Desastres":["Disasters","Desastres","Катастрофы"],
"Elevar tierra":["Raise land","Elevar terra","Поднять землю"],
"Hundir":["Sink","Afundar","Опустить"],
"Cordillera":["Mountain range","Cordilheira","Горный хребет"],
"Aplanar":["Flatten","Aplanar","Выровнять"],
"Suavizar":["Smooth","Suavizar","Сгладить"],
"Pintar bosque":["Paint forest","Pintar floresta","Рисовать лес"],
"Pradera":["Meadow","Pradaria","Луг"],
"Desierto":["Desert","Deserto","Пустыня"],
"Nieve":["Snow","Neve","Снег"],
"Pantano":["Swamp","Pântano","Болото"],
"Secar cauce":["Dry channel","Secar leito","Осушить русло"],
"Sembrar vida":["Seed life","Semear vida","Посеять жизнь"],
"Crear animales":["Create animals","Criar animais","Создать животных"],
"Crear tribu":["Create tribe","Criar tribo","Создать племя"],
"Bendición":["Blessing","Bênção","Благословение"],
"Plaga":["Plague","Praga","Чума"],
"Lluvia":["Rain","Chuva","Дождь"],
"Tormenta":["Storm","Tempestade","Шторм"],
"Huracán":["Hurricane","Furacão","Ураган"],
"Ola de calor":["Heat wave","Onda de calor","Волна жары"],
"Congelar región":["Freeze region","Congelar região","Заморозить регион"],
"Eclipse":["Eclipse","Eclipse","Затмение"],
"Era de hielo global":["Global ice age","Era do gelo global","Глобальный ледниковый период"],
"Meteorito":["Meteorite","Meteorito","Метеорит"],
"Volcán":["Volcano","Vulcão","Вулкан"],
"Terremoto":["Earthquake","Terremoto","Землетрясение"],
"Tsunami":["Tsunami","Tsunami","Цунами"],
"Incendio":["Fire","Incêndio","Пожар"],
"Lluvia de meteoros":["Meteor shower","Chuva de meteoros","Метеорный дождь"],
"Invocar invasión alienígena":["Summon alien invasion","Invocar invasão alienígena","Призвать инопланетное вторжение"],
"Fundar ciudad":["Found city","Fundar cidade","Основать город"],
"Inspiración":["Inspiration","Inspiração","Вдохновение"],
"Provocar guerra":["Provoke war","Provocar guerra","Спровоцировать войну"],
"Paz y comercio":["Peace and trade","Paz e comércio","Мир и торговля"],
"Prosperidad":["Prosperity","Prosperidade","Процветание"],
"Planeta entero":["Whole planet","Planeta inteiro","Вся планета"],
"Seguir a un ser":["Follow a being","Seguir um ser","Следовать за существом"],
"Levanta el terreno y crea continentes, islas y cordilleras. Arrastra sobre el planeta 3D para dibujar tierra nueva.":
["Raises the terrain and creates continents, islands and mountain ranges. Drag over the 3D planet to draw new land.",
 "Levanta o terreno e cria continentes, ilhas e cordilheiras. Arraste sobre o planeta 3D para desenhar terra nova.",
 "Поднимает рельеф и создаёт континенты, острова и горные хребты. Проводите по планете 3D, чтобы рисовать новую сушу."],
"Hunde el terreno bajo el mar: abre océanos, bahías y estrechos entre continentes.":
["Sinks the terrain beneath the sea: opens oceans, bays and straits between continents.",
 "Afunda o terreno sob o mar: abre oceanos, baías e estreitos entre continentes.",
 "Опускает рельеф под море: открывает океаны, заливы и проливы между континентами."],
"Levanta picos altos y rocosos con nieve en las cumbres. Ideal para cadenas montañosas.":
["Raises tall rocky peaks with snow on the summits. Ideal for mountain chains.",
 "Levanta picos altos e rochosos com neve nos cumes. Ideal para cadeias montanhosas.",
 "Поднимает высокие скалистые пики со снегом на вершинах. Идеально для горных цепей."],
"Nivela el terreno a la altura del punto donde empezaste a pintar. Perfecto para llanuras y mesetas.":
["Levels the terrain to the height where you started painting. Perfect for plains and plateaus.",
 "Nivela o terreno à altura do ponto onde começou a pintar. Perfeito para planícies e planaltos.",
 "Выравнивает рельеф до высоты точки, где вы начали рисовать. Отлично для равнин и плато."],
"Suaviza costas y laderas para que el planeta se vea natural, como en Google Earth.":
["Smooths coasts and slopes so the planet looks natural, like Google Earth.",
 "Suaviza costas e encostas para o planeta parecer natural, como no Google Earth.",
 "Сглаживает берега и склоны, чтобы планета выглядела естественно, как в Google Earth."],
"Pinta vegetación densa y humedad. Los bosques atraen animales y alimentan a las ciudades cercanas.":
["Paints dense vegetation and moisture. Forests attract animals and feed nearby cities.",
 "Pinta vegetação densa e umidade. As florestas atraem animais e alimentam as cidades próximas.",
 "Рисует густую растительность и влагу. Леса привлекают животных и кормят близкие города."],
"Pinta hierba verde y tierra fértil, el mejor sitio para que nazcan herbívoros y aldeas.":
["Paints green grass and fertile land, the best place for herbivores and villages to be born.",
 "Pinta erva verde e terra fértil, o melhor lugar para nascerem herbívoros e aldeias.",
 "Рисует зелёную траву и плодородную землю — лучшее место для рождения травоядных и деревень."],
"Seca la tierra y la convierte en arena caliente. La vida tendrá que adaptarse o marcharse.":
["Dries the land into hot sand. Life will have to adapt or leave.",
 "Seca a terra e a converte em areia quente. A vida terá que se adaptar ou partir.",
 "Высушивает землю в горячий песок. Жизни придётся приспособиться или уйти."],
"Enfría la zona y la cubre de nieve e hielo, incluso en el ecuador si insistes.":
["Cools the zone and covers it with snow and ice, even at the equator if you insist.",
 "Esfria a zona e a cobre de neve e gelo, mesmo no equador se insistir.",
 "Охлаждает зону и покрывает её снегом и льдом, даже на экваторе, если настаивать."],
"Inunda la tierra de humedad y vegetación espesa. Mucha vida, poca agricultura.":
["Floods the land with moisture and thick vegetation. Lots of life, little farming.",
 "Inunda a terra de umidade e vegetação espessa. Muita vida, pouca agricultura.",
 "Заливает землю влагой и густой растительностью. Много жизни, мало земледелия."],
"Dibuja tu propio río arrastrando sobre la tierra: el cauce se abre, riega su ribera fértil y recibe nombre propio. Únelo al mar, a un lago o a otro río.":
["Draw your own river by dragging over the land: the channel opens, waters its fertile bank and receives its own name. Join it to the sea, a lake or another river.",
 "Desenhe seu próprio rio arrastando sobre a terra: o leito se abre, rega sua margem fértil e recebe nome próprio. Una-o ao mar, a um lago ou a outro rio.",
 "Нарисуйте свою реку, проводя по суше: русло откроется, оросит плодородный берег и получит собственное название. Соедините её с морем, озером или другой рекой."],
"Crea un lago donde quieras arrastrando sobre la tierra: agua dulce quieta para patos, ganado y ciudades, con nombre propio.":
["Create a lake wherever you want by dragging over the land: still fresh water for ducks, livestock and cities, with its own name.",
 "Crie um lago onde quiser arrastando sobre a terra: água doce parada para patos, gado e cidades, com nome próprio.",
 "Создайте озеро где угодно, проводя по суше: спокойная пресная вода для уток, скота и городов, с собственным названием."],
"Quita el río o lago que tú creaste. Los ríos naturales no se secan así: vuelven si el relieve y la lluvia los mandan.":
["Removes the river or lake you created. Natural rivers don't dry up this way: they return if terrain and rain command it.",
 "Remove o rio ou lago que você criou. Os rios naturais não secam assim: voltam se o relevo e a chuva mandarem.",
 "Убирает созданную вами реку или озеро. Природные реки так не высыхают: они вернутся, если рельеф и дождь велят."],
"La semilla de todo: en tierra crea vegetación y en el océano vida primitiva que evolucionará a peces.":
["The seed of everything: on land it creates vegetation and in the ocean primitive life that will evolve into fish.",
 "A semente de tudo: na terra cria vegetação e no oceano vida primitiva que evoluirá para peixes.",
 "Семя всего: на суше создаёт растительность, а в океане — примитивную жизнь, которая эволюционирует в рыб."],
"Elige tú la especie en el selector —gallinas, patos, vacas, ovejas, lobos, salmones— o deja Automática y el bioma arma el grupo fundador. Nacen en estilo pixel, pulguitas junto a las ciudades, y evolucionan a su ritmo.":
["Choose the species yourself in the picker —chickens, ducks, cows, sheep, wolves, salmon— or leave Automatic and the biome builds the founding group. They are born in pixel style, tiny beside the cities, and evolve at their own pace.",
 "Escolha você a espécie no seletor —galinhas, patos, vacas, ovelhas, lobos, salmões— ou deixe Automática e o bioma monta o grupo fundador. Nascem em estilo pixel, pequenininhos junto às cidades, e evoluem no seu ritmo.",
 "Выберите вид сами в селекторе — куры, утки, коровы, овцы, волки, лососи — или оставьте «Автоматически», и биом соберёт группу основателей. Они рождаются в пиксельном стиле, крошечные рядом с городами, и эволюционируют в своём темпе."],
"Crea una tribu de los habitantes únicos de este mundo. Cada uno tendrá nombre, personalidad y oficio, y su linaje evolucionará despacio.":
["Creates a tribe of this world's unique inhabitants. Each will have a name, personality and trade, and their lineage will evolve slowly.",
 "Cria uma tribo dos habitantes únicos deste mundo. Cada um terá nome, personalidade e ofício, e sua linhagem evoluirá devagar.",
 "Создаёт племя уникальных жителей этого мира. У каждого будут имя, характер и ремесло, а их род будет медленно эволюционировать."],
"Bendice una región: crece la vegetación, sanan las criaturas y las ciudades ganan población y felicidad.":
["Blesses a region: vegetation grows, creatures heal and cities gain population and happiness.",
 "Abençoa uma região: cresce a vegetação, saram as criaturas e as cidades ganham população e felicidade.",
 "Благословляет регион: растительность растёт, существа исцеляются, города получают население и счастье."],
"Desata una enfermedad sobre la región: mueren animales y la población de las ciudades se desploma.":
["Unleashes a disease over the region: animals die and city population collapses.",
 "Desata uma doença sobre a região: morrem animais e a população das cidades desaba.",
 "Насылает болезнь на регион: животные гибнут, население городов резко падает."],
"Lluvia divina sobre la zona: humedece la tierra, hace crecer la vegetación y apaga incendios.":
["Divine rain over the zone: moistens the land, grows vegetation and puts out fires.",
 "Chuva divina sobre a zona: umedece a terra, faz crescer a vegetação e apaga incêndios.",
 "Божественный дождь над зоной: увлажняет землю, растит растительность и тушит пожары."],
"Crea una tormenta que viaja por el planeta con rayos. Puede prender incendios… o regar tus bosques.":
["Creates a storm that travels the planet with lightning. It may start fires… or water your forests.",
 "Cria uma tempestade que viaja pelo planeta com raios. Pode prender incêndios… ou regar suas florestas.",
 "Создаёт шторм, путешествующий по планете с молниями. Он может зажечь пожары… или полить ваши леса."],
"Un ciclón gigante que arrasa costas y ciudades a su paso, dejando la tierra empapada.":
["A giant cyclone that ravages coasts and cities in its path, leaving the land soaked.",
 "Um ciclone gigante que arrasa costas e cidades em seu caminho, deixando a terra encharcada.",
 "Гигантский циклон, опустошающий берега и города на пути и оставляющий землю промокшей."],
"Calienta y seca la región: la vegetación se marchita y el desierto avanza.":
["Heats and dries the region: vegetation withers and the desert advances.",
 "Esquenta e seca a região: a vegetação murcha e o deserto avança.",
 "Нагревает и высушивает регион: растительность увядает, пустыня наступает."],
"Congela una región entera: mares helados, tundra y ciudades pasando frío.":
["Freezes a whole region: frozen seas, tundra and cities enduring cold.",
 "Congela uma região inteira: mares gelados, tundra e cidades passando frio.",
 "Замораживает целый регион: замёрзшие моря, тундра и города, терпящие холод."],
"Apaga el sol un rato: el día se vuelve noche, las aves se posan y las ciudades encienden sus luces.":
["Turns off the sun for a while: day becomes night, birds roost and cities turn on their lights.",
 "Apaga o sol por um tempo: o dia vira noite, as aves pousam e as cidades acendem suas luzes.",
 "Выключает солнце на время: день становится ночью, птицы садятся на ночлег, города зажигают огни."],
"Enfría todo el planeta durante una era: casquetes que avanzan, migraciones hacia el ecuador y naciones pasando hambre. Luego el mundo se recupera solo.":
["Cools the whole planet for an era: advancing ice caps, migrations toward the equator and nations going hungry. Then the world recovers on its own.",
 "Esfria todo o planeta durante uma era: calotas que avançam, migrações rumo ao equador e nações passando fome. Depois o mundo se recupera sozinho.",
 "Охлаждает всю планету на эру: наступающие ледяные шапки, миграции к экватору и голодающие нации. Затем мир восстанавливается сам."],
"Lanza una roca del espacio. Deja un cráter, arrasa la vida cercana y si cae al mar provoca un tsunami.":
["Hurls a rock from space. Leaves a crater, ravages nearby life and if it falls into the sea causes a tsunami.",
 "Lança uma rocha do espaço. Deixa uma cratera, arrasa a vida próxima e se cai no mar provoca um tsunami.",
 "Бросает камень из космоса. Оставляет кратер, опустошает жизнь рядом, а упав в море, вызывает цунами."],
"Haz erupcionar un volcán: lava, ceniza y tierra nueva que con el tiempo será muy fértil.":
["Make a volcano erupt: lava, ash and new land that will become very fertile with time.",
 "Faça um vulcão entrar em erupção: lava, cinza e terra nova que com o tempo será muito fértil.",
 "Заставьте вулкан извергаться: лава, пепел и новая земля, которая со временем станет очень плодородной."],
"Abre una falla en la tierra y sacude las ciudades cercanas. Bajo el mar genera tsunamis.":
["Opens a fault in the earth and shakes nearby cities. Under the sea it generates tsunamis.",
 "Abre uma falha na terra e sacode as cidades próximas. Sob o mar gera tsunamis.",
 "Открывает разлом в земле и трясёт близкие города. Под морем порождает цунами."],
"Una ola gigante que se expande desde el océano e inunda las costas y ciudades bajas.":
["A giant wave that expands from the ocean and floods coasts and low cities.",
 "Uma onda gigante que se expande do oceano e inunda as costas e cidades baixas.",
 "Гигантская волна, расходящаяся из океана и затапливающая берега и низкие города."],
"Prende fuego a la vegetación. El incendio se propaga solo si la tierra está seca.":
["Sets vegetation on fire. The fire spreads on its own if the land is dry.",
 "Põe fogo na vegetação. O incêndio se propaga sozinho se a terra estiver seca.",
 "Поджигает растительность. Пожар распространяется сам, если земля сухая."],
"Desata el evento rarísimo: una lluvia de meteoros sobre la región que toques. Cráteres, incendios y un cielo inolvidable.":
["Unleashes the rarest event: a meteor shower over the region you tap. Craters, fires and an unforgettable sky.",
 "Desata o evento raríssimo: uma chuva de meteoros sobre a região que tocar. Crateras, incêndios e um céu inesquecível.",
 "Насылает редчайшее событие: метеорный дождь над регионом, которого вы коснётесь. Кратеры, пожары и незабываемое небо."],
"Solo en Creativo ∞: tócalo y se abre un portal frente a tu cámara sobre tu ciudad mayor; llega el Destructor de otra galaxia con cientos de naves guerreras en una cinemática que puedes saltar. Aparece sí o sí, haya o no especie capaz en tu galaxia. Después, tocar el planeta elige dónde se abre el siguiente portal. En Historia y Solitario nadie la invoca: llega al azar según tus vecinos y tu defensa.":
["Only in Creative ∞: tap it and a portal opens before your camera over your largest city; the Destroyer from another galaxy arrives with hundreds of warships in a cinematic you can skip. It appears no matter what, whether or not a capable species exists in your galaxy. Afterwards, tapping the planet chooses where the next portal opens. In Story and Solo nobody summons it: it arrives at random depending on your neighbors and your defense.",
 "Só em Criativo ∞: toque e um portal se abre diante da sua câmera sobre sua maior cidade; chega o Destruidor de outra galáxia com centenas de naves de guerra em uma cinemática que você pode pular. Aparece de qualquer jeito, haja ou não espécie capaz na sua galáxia. Depois, tocar o planeta escolhe onde se abre o próximo portal. Na História e em Solitário ninguém a invoca: chega ao acaso conforme seus vizinhos e sua defesa.",
 "Только в творческом ∞: нажмите, и перед камерой над вашим крупнейшим городом откроется портал; Разрушитель из другой галактики прибудет с сотнями боевых кораблей в ролике, который можно пропустить. Он появится в любом случае, есть ли в вашей галактике способный вид. Затем нажатие на планету выбирает, где откроется следующий портал. В «Истории» и одиночном режиме его никто не призывает: он приходит случайно, в зависимости от соседей и вашей обороны."],
"Funda una ciudad que elegirá su especialización, sus proyectos y sus inventos según el lugar y sus necesidades.":
["Founds a city that will choose its specialization, projects and inventions according to the place and its needs.",
 "Funda uma cidade que escolherá sua especialização, seus projetos e suas invenções conforme o lugar e suas necessidades.",
 "Основывает город, который выберет специализацию, проекты и изобретения по месту и своим нуждам."],
"Ilumina a la ciudad más cercana: un avance real pero medido. Para acelerar de forma sostenida, invierte fe en ciencia desde Evolución.":
["Enlightens the nearest city: a real but measured advance. To accelerate sustainably, invest faith in science from Evolution.",
 "Ilumina a cidade mais próxima: um avanço real mas medido. Para acelerar de forma sustentada, invista fé em ciência desde Evolução.",
 "Просвещает ближайший город: реальное, но умеренное продвижение. Чтобы ускоряться устойчиво, вкладывайте веру в науку в разделе эволюции."],
"Enciende la rivalidad entre las dos naciones más cercanas al punto que toques.":
["Ignites rivalry between the two nations closest to the point you tap.",
 "Acende a rivalidade entre as duas nações mais próximas do ponto que tocar.",
 "Разжигает соперничество между двумя нациями, ближайшими к точке нажатия."],
"Detiene las guerras de la nación más cercana y abre rutas comerciales que generan fe.":
["Stops the nearest nation's wars and opens trade routes that generate faith.",
 "Detém as guerras da nação mais próxima e abre rotas comerciais que geram fé.",
 "Останавливает войны ближайшей нации и открывает торговые пути, дающие веру."],
"Bendice a la nación más cercana: tesoro, estabilidad y popularidad para su líder, y obras en sus ciudades.":
["Blesses the nearest nation: treasury, stability and popularity for its leader, and works in its cities.",
 "Abençoa a nação mais próxima: tesouro, estabilidade e popularidade para seu líder, e obras em suas cidades.",
 "Благословляет ближайшую нацию: казна, стабильность и популярность лидеру, а также постройки в городах."],
/* ---- Edades, biomas y fauna (nombres) ---- */
"Edad de Piedra":["Stone Age","Idade da Pedra","Каменный век"],
"Bronce y agricultura":["Bronze and agriculture","Bronze e agricultura","Бронза и земледелие"],
"Edad Medieval":["Medieval Age","Idade Medieval","Средневековье"],
"Edad Industrial":["Industrial Age","Idade Industrial","Индустриальная эпоха"],
"Edad Moderna":["Modern Age","Idade Moderna","Современная эпоха"],
"Edad Digital":["Digital Age","Idade Digital","Цифровая эпоха"],
"Edad Espacial":["Space Age","Idade Espacial","Космическая эпоха"],
"Futurista Tipo III–IV":["Futuristic Type III–IV","Futurista Tipo III–IV","Футуристическая Тип III–IV"],
"campamento":["camp","acampamento","лагерь"],
"aldea":["village","aldeia","деревня"],
"pueblo":["town","povoado","городок"],
"ciudad industrial":["industrial city","cidade industrial","промышленный город"],
"gran ciudad":["great city","grande cidade","большой город"],
"metrópoli conectada":["connected metropolis","metrópole conectada","подключённый мегаполис"],
"metrópoli espacial":["space metropolis","metrópole espacial","космический мегаполис"],
"capital planetaria":["planetary capital","capital planetária","планетарная столица"],
"Océano profundo":["Deep ocean","Oceano profundo","Глубокий океан"],
"Aguas someras":["Shallow waters","Águas rasas","Мелководье"],
"Arrecife de coral":["Coral reef","Recife de coral","Коралловый риф"],
"Mar helado":["Frozen sea","Mar gelado","Замёрзшее море"],
"Río":["River","Rio","Река"],
"Lago":["Lake","Lago","Озеро"],
"Delta fluvial":["River delta","Delta fluvial","Речная дельта"],
"Playa":["Beach","Praia","Пляж"],
"Manglar":["Mangrove","Manguezal","Мангры"],
"Pantano y humedal":["Swamp and wetland","Pântano e zona úmida","Болото и водно-болотные угодья"],
"Selva tropical":["Tropical jungle","Selva tropical","Тропические джунгли"],
"Bosque de niebla":["Cloud forest","Floresta de neblina","Туманный лес"],
"Bosque templado":["Temperate forest","Floresta temperada","Умеренный лес"],
"Taiga · bosque boreal":["Taiga · boreal forest","Taiga · floresta boreal","Тайга · бореальный лес"],
"Estepa":["Steppe","Estepe","Степь"],
"Sabana":["Savanna","Savana","Саванна"],
"Matorral mediterráneo":["Mediterranean scrub","Matagal mediterrâneo","Средиземноморский кустарник"],
"Tundra":["Tundra","Tundra","Тундра"],
"Cordillera rocosa":["Rocky mountain range","Cordilheira rochosa","Скалистый хребет"],
"Cumbre nevada":["Snowy summit","Cume nevado","Снежная вершина"],
"Campo de lava":["Lava field","Campo de lava","Лавовое поле"],
"Tierras de cultivo":["Farmland","Terras de cultivo","Пахотные земли"],
"Ribera fluvial":["Riverbank","Margem fluvial","Речной берег"],
"Vaca":["Cow","Vaca","Корова"],
"Oveja":["Sheep","Ovelha","Овца"],
"Cabra":["Goat","Cabra","Коза"],
"Cerdo":["Pig","Porco","Свинья"],
"Caballo":["Horse","Cavalo","Лошадь"],
"Conejo":["Rabbit","Coelho","Кролик"],
"Ciervo":["Deer","Cervo","Олень"],
"Búfalo":["Buffalo","Búfalo","Буйвол"],
"Camello":["Camel","Camelo","Верблюд"],
"Reno":["Reindeer","Rena","Северный олень"],
"Llama":["Llama","Lhama","Лама"],
"Gallina":["Hen","Galinha","Курица"],
"Pato":["Duck","Pato","Утка"],
"Ganso":["Goose","Ganso","Гусь"],
"Cisne":["Swan","Cisne","Лебедь"],
"Lobo":["Wolf","Lobo","Волк"],
"Zorro":["Fox","Raposa","Лиса"],
"Oso":["Bear","Urso","Медведь"],
"León":["Lion","Leão","Лев"],
"Salmón":["Salmon","Salmão","Лосось"],
"Ballena":["Whale","Baleia","Кит"],
"Tiburón":["Shark","Tubarão","Акула"],
"Águila":["Eagle","Águia","Орёл"],
"Búho":["Owl","Coruja","Сова"],
"Automática":["Automatic","Automática","Автоматически"],
/* ---- Economía, tienda y términos vivos ---- */
"Tienda del Umbral":["Threshold Shop","Loja do Umbral","Магазин Порога"],
"Fe del Umbral":["Threshold Faith","Fé do Umbral","Вера Порога"],
"Esencia":["Essence","Essência","Эссенция"],
"Fondos":["Funds","Fundos","Средства"],
"Materiales":["Materials","Materiais","Материалы"],
"Fe":["Faith","Fé","Вера"],
"Ofrenda menor":["Lesser offering","Oferenda menor","Малое приношение"],
"Ofrenda mayor":["Greater offering","Oferenda maior","Большое приношение"],
"Cofre de fe":["Chest of faith","Cofre de fé","Сундук веры"],
"Tesoro del Umbral":["Treasure of the Threshold","Tesouro do Umbral","Сокровище Порога"],
"Impulso sereno":["Serene boost","Impulso sereno","Безмятежный импульс"],
"Pase del Umbral":["Threshold Pass","Passe do Umbral","Пропуск Порога"],
"Comprar":["Buy","Comprar","Купить"],
"Gratis":["Free","Grátis","Бесплатно"],
"Equilibrio del ecosistema":["Ecosystem balance","Equilíbrio do ecossistema","Равновесие экосистемы"],
"Memoria genética":["Genetic memory","Memória genética","Генетическая память"],
"Cuerpo":["Body","Corpo","Тело"],
"Mente":["Mind","Mente","Разум"],
"Comunidad":["Community","Comunidade","Сообщество"],
"Doctrina":["Doctrine","Doutrina","Доктрина"],
"Edades de la civilización":["Civilization ages","Idades da civilização","Эпохи цивилизации"],
"Inteligencia":["Intelligence","Inteligência","Интеллект"],
"Sabiduría":["Wisdom","Sabedoria","Мудрость"],
"Nivel":["Level","Nível","Уровень"],
"nivel":["level","nível","уровень"],
"hab.":["inhab.","hab.","жит."],
"Tesoro":["Treasury","Tesouro","Казна"],
"Ejército":["Army","Exército","Армия"],
"Tecnología":["Technology","Tecnologia","Технологии"],
"Presidente":["President","Presidente","Президент"],
"Rey eterno":["Eternal King","Rei eterno","Вечный король"],
"Capital":["Capital","Capital","Столица"],
"Guerra":["War","Guerra","Война"],
"Paz":["Peace","Paz","Мир"],
"Alianza":["Alliance","Aliança","Союз"],
"Comercio":["Commerce","Comércio","Торговля"],
"Salud":["Health","Saúde","Здоровье"],
"Educación":["Education","Educação","Образование"],
"Empleo":["Employment","Emprego","Занятость"],
"Felicidad":["Happiness","Felicidade","Счастье"],
"Estabilidad":["Stability","Estabilidade","Стабильность"],
"Defensa":["Defense","Defesa","Оборона"],
"Base militar":["Military base","Base militar","Военная база"],
"Aviones de guerra":["Warplanes","Aviões de guerra","Боевые самолёты"],
"Lanzamisiles":["Missile launchers","Lança-mísseis","Ракетные установки"],
"Poderío nuclear":["Nuclear might","Poderio nuclear","Ядерная мощь"],
"Arsenal":["Arsenal","Arsenal","Арсенал"],
"Doctrina nuclear":["Nuclear doctrine","Doutrina nuclear","Ядерная доктрина"],
"Patrulla aliada":["Allied patrol","Patrulha aliada","Союзный патруль"],
"Escaneo":["Scan","Escaneamento","Сканирование"],
"Amenaza":["Threat","Ameaça","Угроза"],
"Preparación":["Readiness","Preparação","Готовность"],
"Integridad":["Integrity","Integridade","Целостность"],
"Flota":["Fleet","Frota","Флот"],
"Nave nodriza":["Mothership","Nave-mãe","Материнский корабль"],
"Rayos láser":["Laser beams","Raios laser","Лазерные лучи"],
"Abducidos":["Abducted","Abduzidos","Похищенные"],
"Ruinas":["Ruins","Ruínas","Руины"],
"Incendios":["Fires","Incêndios","Пожары"],
"Huracanes":["Hurricanes","Furacões","Ураганы"],
"Pandemia":["Pandemic","Pandemia","Пандемия"],
"Sequía":["Drought","Seca","Засуха"],
"Tormentas":["Storms","Tempestades","Штормы"],
"Terremotos":["Earthquakes","Terremotos","Землетрясения"],
"Elecciones":["Elections","Eleições","Выборы"],
"Guerras":["Wars","Guerras","Войны"],
"Desastres":["Disasters","Desastres","Катастрофы"],
"Milagros":["Miracles","Milagres","Чудеса"],
"Lista de tareas":["Task list","Lista de tarefas","Список задач"],
"Taller de especies":["Species workshop","Oficina de espécies","Мастерская видов"],
"Códice Vivo":["Living Codex","Códice Vivo","Живой кодекс"],
"Lore central":["Central lore","Lore central","Центральный лор"],
"Tu apariencia":["Your appearance","Sua aparência","Ваша внешность"],
"Buscar":["Search","Buscar","Поиск"],
"Encargos":["Errands","Missões","Поручения"],
"Mensajes":["Messages","Mensagens","Сообщения"],
"Informes":["Briefings","Informes","Сводки"],
"Inversión":["Investment","Investimento","Инвестиции"],
"Sectores":["Sectors","Setores","Отрасли"],
"Objetivos":["Goals","Objetivos","Цели"],
"Recompensa":["Reward","Recompensa","Награда"],
"Completado":["Completed","Completado","Выполнено"],
"Bloqueado":["Locked","Bloqueado","Заблокировано"],
"Desbloqueado":["Unlocked","Desbloqueado","Разблокировано"],
"Requisitos":["Requirements","Requisitos","Требования"],
"Coste":["Cost","Custo","Стоимость"],
"Precio":["Price","Preço","Цена"],
"por minuto":["per minute","por minuto","в минуту"],
"por segundo":["per second","por segundo","в секунду"],
"Resonancia del ancla":["Anchor resonance","Ressonância da âncora","Резонанс якоря"],
"Balanza moral":["Moral balance","Balança moral","Нравственный баланс"],
"Bueno":["Good","Bom","Добрый"],
"Malo":["Evil","Mau","Злой"],
"Gratitud":["Gratitude","Gratidão","Благодарность"],
"Tributo":["Tribute","Tributo","Дань"],
"Oraciones":["Prayers","Orações","Молитвы"],
"Ciudadanos":["Citizens","Cidadãos","Граждане"],
"Familias":["Families","Famílias","Семьи"],
"Profesión":["Profession","Profissão","Профессия"],
"Edad":["Age","Idade","Возраст"],
"Años":["Years","Anos","Лет"],
"Año":["Year","Ano","Год"],
"Primavera":["Spring","Primavera","Весна"],
"Verano":["Summer","Verão","Лето"],
"Otoño":["Autumn","Outono","Осень"],
"Invierno":["Winter","Inverno","Зима"],
"Día":["Day","Dia","День"],
"Noche":["Night","Noite","Ночь"],
"Temperatura":["Temperature","Temperatura","Температура"],
"Tierra":["Land","Terra","Суша"],
"Océano":["Ocean","Oceano","Океан"],
"Verde":["Green","Verde","Зелень"],
"Vegetación":["Vegetation","Vegetação","Растительность"],
"Herbívoros":["Herbivores","Herbívoros","Травоядные"],
"Depredadores":["Predators","Predadores","Хищники"],
"Peces":["Fish","Peixes","Рыбы"],
"Aves":["Birds","Aves","Птицы"],
"Especies":["Species","Espécies","Виды"],
"Biomas":["Biomes","Biomas","Биомы"],
"Fauna":["Fauna","Fauna","Фауна"],
"Personas":["People","Pessoas","Люди"],
"Oficios":["Trades","Ofícios","Ремёсла"],
"Médico":["Doctor","Médico","Врач"],
"Bombero":["Firefighter","Bombeiro","Пожарный"],
"Policía":["Police officer","Policial","Полицейский"],
"Ladrón":["Thief","Ladrão","Вор"],
"Agricultor":["Farmer","Agricultor","Фермер"],
"Científico":["Scientist","Cientista","Учёный"],
"Ingeniero":["Engineer","Engenheiro","Инженер"],
"Soldado":["Soldier","Soldado","Солдат"],
"Pescador":["Fisherman","Pescador","Рыбак"],
"Comerciante":["Merchant","Comerciante","Торговец"],
"Maestro":["Teacher","Professor","Учитель"],
"Artista":["Artist","Artista","Художник"],
"Constructor":["Builder","Construtor","Строитель"],
"Minero":["Miner","Minerador","Шахтёр"],
"Explorador":["Explorer","Explorador","Исследователь"],
"Observadores":["Observers","Observadores","Наблюдатели"],
"Científicos":["Scientists","Cientistas","Учёные"],
"Ingenieros mineros":["Mining engineers","Engenheiros mineradores","Горные инженеры"],
"Ingenieros de defensa":["Defense engineers","Engenheiros de defesa","Инженеры обороны"],
"Estación orbital":["Orbital station","Estação orbital","Орбитальная станция"],
"Escudo planetario":["Planetary shield","Escudo planetário","Планетарный щит"],
"Plataformas":["Platforms","Plataformas","Платформы"],
"Sondas":["Probes","Sondas","Зонды"],
"Naves":["Ships","Naves","Корабли"],
"Minería espacial":["Space mining","Mineração espacial","Космическая добыча"],
"Cohetería":["Rocketry","Fogueteria","Ракетостроение"],
"Satélites":["Satellites","Satélites","Спутники"],
"Propulsión interestelar":["Interstellar propulsion","Propulsão interestelar","Межзвёздная тяга"],
"Megaproyectos":["Megaprojects","Megaprojetos","Мегапроекты"],
"Obras orbitales":["Orbital works","Obras orbitais","Орбитальные постройки"],
"Cola de obras":["Works queue","Fila de obras","Очередь построек"],
"En marcha":["Underway","Em andamento","В работе"],
"Esperando":["Waiting","Esperando","В ожидании"],
"Terminado":["Finished","Terminado","Завершено"],
"Semilla":["Seed","Semente","Зерно"],
"Universo":["Universe","Universo","Вселенная"],
"Planetas":["Planets","Planetas","Планеты"],
"Estrella":["Star","Estrela","Звезда"],
"Órbita":["Orbit","Órbita","Орбита"],
"Alienígenas":["Aliens","Alienígenas","Инопланетяне"],
"Civilizaciones alienígenas":["Alien civilizations","Civilizações alienígenas","Инопланетные цивилизации"],
"Tu mundo":["Your world","Seu mundo","Ваш мир"],
"Modo observador":["Observer mode","Modo observador","Режим наблюдателя"],
"Chispa de vida":["Spark of life","Faísca de vida","Искра жизни"],
"Portal":["Portal","Portal","Портал"],
"Umbral":["Threshold","Umbral","Порог"],
"Exiliado":["Exile","Exilado","Изгнанник"],
"Ancla":["Anchor","Âncora","Якорь"],
"Aura":["Aura","Aura","Аура"],
"Inmortal":["Immortal","Imortal","Бессмертный"],
"Descendientes":["Descendants","Descendentes","Потомки"],
"Legado":["Legacy","Legado","Наследие"],
"Altares":["Altars","Altares","Алтари"],
"Ofrendas":["Offerings","Oferendas","Приношения"],
"Fe divina: la base de la economía, y se gana jugando de forma justa. Sin población ni ciudades manda la resonancia del ancla (hasta 90): moldear tu hogar unos minutos basta para tu primera tribu. Con pueblo, tu gente produce fe cada minuto y tus actos te devuelven parte de lo que cuestan; ser bueno (bendecir, paz, escuchar oraciones) o malo (miedo y castigo) hace rendir aún más, y tu estilo se recuerda. Los precios no cambian: la Tienda del Umbral vende paquetes de fe como acelerador para crear a lo grande ya, nunca como obligación. Mira tu balanza y tu ritmo en Evolución.":
["Divine faith: the base of the economy, earned by playing fairly. With no population or cities, anchor resonance rules (up to 90): shaping your home for a few minutes is enough for your first tribe. With a people, they produce faith every minute and your acts return part of their cost; being good (blessing, peace, listening to prayers) or evil (fear and punishment) makes it yield even more, and your style is remembered. Prices don't change: the Threshold Shop sells faith packs as an accelerator to create big right now, never as an obligation. See your balance and pace in Evolution.",
 "Fé divina: a base da economia, ganha jogando de forma justa. Sem população nem cidades manda a ressonância da âncora (até 90): moldar seu lar por alguns minutos basta para sua primeira tribo. Com povo, sua gente produz fé a cada minuto e seus atos devolvem parte do que custam; ser bom (abençoar, paz, ouvir orações) ou mau (medo e castigo) faz render ainda mais, e seu estilo é lembrado. Os preços não mudam: a Loja do Umbral vende pacotes de fé como acelerador para criar em grande já, nunca como obrigação. Veja sua balança e seu ritmo em Evolução.",
 "Божественная вера: основа экономики, зарабатывается честной игрой. Без населения и городов правит резонанс якоря (до 90): несколько минут лепки дома хватит на первое племя. С народом люди производят веру каждую минуту, а ваши действия возвращают часть стоимости; добро (благословения, мир, слушание молитв) или зло (страх и наказание) дают ещё больше, и ваш стиль запоминается. Цены не меняются: Магазин Порога продаёт пакеты веры как ускоритель для большого творчества прямо сейчас, никогда как обязанность. Смотрите баланс и темп в разделе эволюции."],
/* ---- Avisos frecuentes ---- */
"No puedes interferir en la evolución de un planeta ajeno.":
["You cannot interfere in another planet's evolution.",
 "Você não pode interferir na evolução de um planeta alheio.",
 "Вы не можете вмешиваться в эволюцию чужой планеты."],
"🔒 Las leyes del planeta duermen: despiertan al despertar el planeta (7% verde o 6% de océano vivo), junto a Lluvia.":
["🔒 The planet's laws sleep: they wake when the planet wakes (7% green or 6% living ocean), together with Rain.",
 "🔒 As leis do planeta dormem: despertam ao despertar o planeta (7% verde ou 6% de oceano vivo), junto com Chuva.",
 "🔒 Законы планеты спят: они проснутся, когда проснётся планета (7% зелени или 6% живого океана), вместе с Дождём."],
"En Historia no eliges el planeta ni sus biomas: caerás al azar. Solo tu apariencia es tuya.":
["In Story you don't choose the planet or its biomes: you will fall at random. Only your appearance is yours.",
 "Na História você não escolhe o planeta nem seus biomas: cairá ao acaso. Só sua aparência é sua.",
 "В «Истории» вы не выбираете планету и её биомы: вы упадёте случайно. Ваше — только внешность."],
"Mapa político visible: cada país de su color":
["Political map visible: each country in its color",
 "Mapa político visível: cada país da sua cor",
 "Политическая карта видна: каждая страна своим цветом"],
"Mapa político oculto: solo el terreno":
["Political map hidden: terrain only",
 "Mapa político oculto: só o terreno",
 "Политическая карта скрыта: только рельеф"],
"El día dura lo normal":["The day lasts the normal length","O dia dura o normal","День длится обычное время"],
"Tu navegador no soporta WebGL 3D.":["Your browser does not support WebGL 3D.","Seu navegador não suporta WebGL 3D.","Ваш браузер не поддерживает WebGL 3D."],
"📸 Foto del planeta guardada":["📸 Planet photo saved","📸 Foto do planeta salva","📸 Фото планеты сохранено"],
"Vista del planeta entero":["Whole-planet view","Vista do planeta inteiro","Вид всей планеты"],
"Todavía no hay personajes: siembra vida primero.":
["There are no characters yet: seed life first.",
 "Ainda não há personagens: semeie vida primeiro.",
 "Персонажей пока нет: сначала посейте жизнь."],
"Minimapa visible":["Minimap visible","Minimapa visível","Мини-карта видна"],
"Minimapa oculto":["Minimap hidden","Minimapa oculto","Мини-карта скрыта"],
"En Historia el planeta no se elige: elige tu apariencia y materialízate; caerás al azar.":
["In Story the planet is not chosen: choose your appearance and materialize; you will fall at random.",
 "Na História o planeta não se escolhe: escolha sua aparência e materialize-se; cairá ao acaso.",
 "В «Истории» планета не выбирается: выберите внешность и материализуйтесь; вы упадёте случайно."],
"El azar de Historia no se ensaya antes: elige tu apariencia y materialízate; caerás donde el Umbral te deje.":
["Story's randomness is not rehearsed beforehand: choose your appearance and materialize; you will fall where the Threshold leaves you.",
 "O acaso da História não se ensaia antes: escolha sua aparência e materialize-se; cairá onde o Umbral deixar você.",
 "Случайность «Истории» не репетируется заранее: выберите внешность и материализуйтесь; вы упадёте там, где вас оставит Порог."],
"Tu apariencia sí la eliges tú: forma, colores y rasgos al materializarte.":
["Your appearance is yours to choose: shape, colors and traits when you materialize.",
 "Sua aparência sim você escolhe: forma, cores e traços ao se materializar.",
 "Внешность выбираете вы: форму, цвета и черты при материализации."],
"Opciones restablecidas":["Settings reset","Opções restabelecidas","Настройки сброшены"],
"La pantalla completa no está disponible aquí.":
["Fullscreen is not available here.",
 "A tela cheia não está disponível aqui.",
 "Полный экран здесь недоступен."],
"Empieza tu mundo o crea tu sistema antes de guardar.":
["Start your world or create your system before saving.",
 "Comece seu mundo ou crie seu sistema antes de salvar.",
 "Начните свой мир или создайте систему перед сохранением."],
"Partida descargada: impórtala cuando quieras seguir":
["Game downloaded: import it whenever you want to continue",
 "Partida baixada: importe-a quando quiser continuar",
 "Игра скачана: импортируйте её, когда захотите продолжить"],
"WebGL 3D no disponible":["WebGL 3D unavailable","WebGL 3D indisponível","WebGL 3D недоступен"],
"Sin avance":["No advance","Sem avanço","Без продвижения"],
};

/* Etiquetas de escala y estado que nacen en otros módulos */
D["Aleja más: todo el sistema solar"]=["Zoom out more: the whole solar system","Afaste mais: todo o sistema solar","Отдалите ещё: вся солнечная система"];
D["Vista planetaria"]=["Planetary view","Vista planetária","Вид планеты"];
D["Vista continental"]=["Continental view","Vista continental","Вид континента"];
D["Vista regional"]=["Regional view","Vista regional","Региональный вид"];
D["Vista local"]=["Local view","Vista local","Местный вид"];
D["Entre las calles"]=["Among the streets","Entre as ruas","Среди улиц"];
D["A ras del suelo · cielo y atmósfera"]=["At ground level · sky and atmosphere","Ao nível do solo · céu e atmosfera","У самой земли · небо и атмосфера"];
D["★ Nivel máximo de evolución"]=["★ Maximum evolution level","★ Nível máximo de evolução","★ Максимальный уровень эволюции"];
D["Nivel máximo de evolución"]=["Maximum evolution level","Nível máximo de evolução","Максимальный уровень эволюции"];


D["Estado"]=["Status","Estado","Состояние"];
D["Tienda"]=["Shop","Loja","Магазин"];
D["Explorar"]=["Explore","Explorar","Исследовать"];
D["vista"]=["view","vista","вид"];
D["cámara"]=["camera","câmera","камера"];
D["guardar"]=["save","salvar","сохранить"];
D["Capítulo I"]=["Chapter I","Capítulo I","Глава I"];
D["Capítulo II"]=["Chapter II","Capítulo II","Глава II"];
D["Despierta el planeta"]=["Wake the planet","Desperte o planeta","Пробудите планету"];
D["Primera civilización"]=["First civilization","Primeira civilização","Первая цивилизация"];
D["Sistema · al caer"]=["System · upon falling","Sistema · ao cair","Система · при падении"];
D["Tienda del Umbral: Esencia, pase y encargos"]=["Threshold Shop: Essence, pass and errands","Loja do Umbral: Essência, passe e missões","Магазин Порога: эссенция, пропуск и поручения"];
D["No eliges el planeta ni sus biomas: apareces al azar. Solo tu apariencia es tuya. Seis capítulos con objetivos te guían de la primera vida al Tipo IV."]=["You don't choose the planet or its biomes: you appear at random. Only your appearance is yours. Six chapters with goals guide you from the first life to Type IV.","Você não escolhe o planeta nem seus biomas: aparece ao acaso. Só sua aparência é sua. Seis capítulos com objetivos guiam você da primeira vida ao Tipo IV.","Вы не выбираете планету и её биомы: вы появляетесь случайно. Ваше — только внешность. Шесть глав с целями ведут вас от первой жизни к Типу IV."];
D["Explorar:"]=["Explore:","Explorar:","Исследование:"];
D["arrastra para girar y usa la rueda para zoom, del planeta entero a entre las calles. Clic en una criatura o ciudad para conocerla."]=["drag to rotate and use the wheel to zoom, from the whole planet to among the streets. Click a creature or city to meet it.","arraste para girar e use a roda para zoom, do planeta inteiro a entre as ruas. Clique em uma criatura ou cidade para conhecê-la.","перетаскивайте для вращения и используйте колесо для масштаба, от всей планеты до улиц. Нажмите существо или город, чтобы познакомиться."];

D["Tu mundo está listo"]=["Your world is ready","Seu mundo está pronto","Ваш мир готов"];
D["Cargando…"]=["Loading…","Carregando…","Загрузка…"];
D["Consejo: la fe es resonancia y la base de la economía. La producen la vida, las ciudades felices y los santuarios."]=["Tip: faith is resonance and the base of the economy. Life, happy cities and sanctuaries produce it.","Dica: a fé é ressonância e a base da economia. A vida, as cidades felizes e os santuários a produzem.","Совет: вера — это резонанс и основа экономики. Её производят жизнь, счастливые города и святилища."];
D["Lore: eres un exiliado Tipo IV anclado a un planeta desnudo, en un universo ya habitado por civilizaciones previas. La historia completa vive en Guía → Lore central."]=["Lore: you are a Type IV exile anchored to a bare planet, in a universe already inhabited by earlier civilizations. The full story lives in Guide → Central lore.","Lore: você é um exilado Tipo IV ancorado a um planeta nu, em um universo já habitado por civilizações anteriores. A história completa vive em Guia → Lore central.","Лор: вы — изгнанник Типа IV, привязанный к голой планете во вселенной, уже населённой прежними цивилизациями. Полная история — в разделе «Гид → Центральный лор»."];
D["Consejo: eres el dios de un solo planeta. Los demás evolucionan solos: obsérvalos y aprende de ellos."]=["Tip: you are the god of one single planet. The others evolve on their own: observe them and learn from them.","Dica: você é o deus de um só planeta. Os demais evoluem sozinhos: observe-os e aprenda com eles.","Совет: вы — бог одной планеты. Остальные развиваются сами: наблюдайте и учитесь у них."];
D["Consejo: en Reportes, Nara te dice qué sector necesita inversión antes de que sea crisis."]=["Tip: in Reports, Nara tells you which sector needs investment before it becomes a crisis.","Dica: em Relatórios, Nara diz qual setor precisa de investimento antes de virar crise.","Совет: в отчётах Нара скажет, какая отрасль нуждается во вложениях, пока не стала кризисом."];
D["Consejo: aleja el zoom hasta el final y verás tu sistema solar entero."]=["Tip: zoom all the way out and you will see your whole solar system.","Dica: afaste o zoom até o fim e verá seu sistema solar inteiro.","Совет: отдалите масштаб до конца — и увидите всю солнечную систему."];
D["Naciste en una civilización Tipo IV: tu pueblo habitaba dimensiones, no planetas."]=["You were born in a Type IV civilization: your people inhabited dimensions, not planets.","Você nasceu em uma civilização Tipo IV: seu povo habitava dimensões, não planetas.","Вы родились в цивилизации Типа IV: ваш народ жил в измерениях, а не на планетах."];
D["Cruzaste el Umbral solo. La ruta se rompió y los tuyos quedaron al otro lado."]=["You crossed the Threshold alone. The route broke and your people stayed on the other side.","Você cruzou o Umbral sozinho. A rota se rompeu e os seus ficaram do outro lado.","Вы пересекли Порог в одиночку. Путь оборвался, и ваши остались по другую сторону."];
D["Este universo no podía sostener tu forma infinita. Te materializaste en un solo ser: solo tu apariencia quedó en tus manos."]=["This universe could not sustain your infinite form. You materialized into a single being: only your appearance remained in your hands.","Este universo não podia sustentar sua forma infinita. Você se materializou em um só ser: só sua aparência ficou em suas mãos.","Эта вселенная не могла удержать вашу бесконечную форму. Вы материализовались в одном существе: в ваших руках осталась только внешность."];
D["Y no llegaste a un universo vacío: las civilizaciones alienígenas ya existían. Pero tu ancla solo pudo fijarse en un mundo sin civilización: caíste al azar en un planeta desnudo."]=["And you did not arrive in an empty universe: alien civilizations already existed. But your anchor could only fix itself on a world without civilization: you fell at random onto a bare planet.","E você não chegou a um universo vazio: as civilizações alienígenas já existiam. Mas sua âncora só pôde se fixar em um mundo sem civilização: você caiu ao acaso em um planeta nu.","И вы прибыли не в пустую вселенную: инопланетные цивилизации уже существовали. Но ваш якорь мог закрепиться только на мире без цивилизации: вы случайно упали на голую планету."];
D["Los vecinos no te conocen ni su fe es tuya. La salida es empezar desde cero: sembrar tu vida y guiar tu civilización hasta el Tipo IV."]=["The neighbors don't know you and their faith is not yours. The way out is to start from zero: seed your life and guide your civilization to Type IV.","Os vizinhos não conhecem você e a fé deles não é sua. A saída é começar do zero: semear sua vida e guiar sua civilização até o Tipo IV.","Соседи вас не знают, и их вера не ваша. Выход — начать с нуля: посеять свою жизнь и вести цивилизацию к Типу IV."];
D["Cuando lo logre, el Umbral volverá a abrirse. Entonces podrás volver a casa."]=["When it succeeds, the Threshold will open again. Then you can go back home.","Quando conseguir, o Umbral voltará a se abrir. Então você poderá voltar para casa.","Когда она достигнет цели, Порог откроется снова. Тогда вы сможете вернуться домой."];
D["Lore, cinemática y tareas"]=["Lore, cinematic and tasks","Lore, cinemática e tarefas","Лор, ролик и задачи"];
D["Créate a ti primero"]=["Create yourself first","Crie você primeiro","Сначала создайте себя"];
D["Diseña a El Primero, tu viva imagen: nombre, epíteto, arquetipo, don y aura. Al entrar a tu planeta te materializarás el primero de ese mundo, solo y siempre señalado con tu aura."]=["Design The First, your living image: name, epithet, archetype, gift and aura. When you enter your planet you will materialize first in that world, alone and always marked by your aura.","Desenhe O Primeiro, sua viva imagem: nome, epíteto, arquétipo, dom e aura. Ao entrar no seu planeta você se materializará o primeiro desse mundo, sozinho e sempre assinalado com sua aura.","Создайте Первого, ваш живой образ: имя, эпитет, архетип, дар и ауру. Войдя на планету, вы материализуетесь первым в том мире, в одиночестве и всегда отмечены аурой."];
D["Elige tu apariencia"]=["Choose your appearance","Escolha sua aparência","Выберите внешность"];
D["Forma, colores, orejas, cresta, cola, patrón, rasgos y dones de tus seres, con presupuesto de esencia. Mientras seas el único ser en el planeta es gratis."]=["Shape, colors, ears, crest, tail, pattern, traits and gifts of your beings, with an essence budget. While you are the only being on the planet it is free.","Forma, cores, orelhas, crista, cauda, padrão, traços e dons dos seus seres, com orçamento de essência. Enquanto você for o único ser no planeta é grátis.","Форма, цвета, уши, гребень, хвост, узор, черты и дары ваших существ, с бюджетом эссенции. Пока вы единственное существо на планете, это бесплатно."];
D["Materialízate al azar"]=["Materialize at random","Materialize-se ao acaso","Материализуйтесь случайно"];
D["Entra a tu único planeta"]=["Enter your only planet","Entre no seu único planeta","Войдите на вашу единственную планету"];
D["Ya estás en el planeta, señalado"]=["You are on the planet, marked","Você já está no planeta, assinalado","Вы уже на планете и отмечены"];
D["Moldea un hogar"]=["Shape a home","Molde um lar","Вылепите дом"];
D["Siembra vida en tierra y océano"]=["Seed life on land and ocean","Semeie vida na terra e no oceano","Посейте жизнь на суше и в океане"];
D["Pinta verde en los continentes y vida primitiva en el mar. La evolución hará el resto, despacio."]=["Paint green on the continents and primitive life in the sea. Evolution will do the rest, slowly.","Pinte verde nos continentes e vida primitiva no mar. A evolução fará o resto, devagar.","Нарисуйте зелень на континентах и примитивную жизнь в море. Эволюция сделает остальное, медленно."];
D["Crea la cadena de la vida"]=["Create the chain of life","Crie a cadeia da vida","Создайте цепочку жизни"];
D["Crear animales se desbloquea al despertar el planeta (7% verde o 6% de océano vivo). Herbívoros, depredadores, peces y aves únicos, cada uno a su ritmo."]=["Create animals unlocks when the planet wakes (7% green or 6% living ocean). Unique herbivores, predators, fish and birds, each at its own pace.","Criar animais se desbloqueia ao despertar o planeta (7% verde ou 6% de oceano vivo). Herbívoros, predadores, peixes e aves únicos, cada um no seu ritmo.","Создание животных разблокируется при пробуждении планеты (7% зелени или 6% живого океана). Уникальные травоядные, хищники, рыбы и птицы, каждый в своём темпе."];
D["Funda la primera ciudad"]=["Found the first city","Funde a primeira cidade","Основывайте первый город"];
D["Fundar ciudad se desbloquea con 15 habitantes. Hospitales, escuelas, policía, bomberos y mercados nacerán cuando la ciudad crezca."]=["Found city unlocks with 15 inhabitants. Hospitals, schools, police, firefighters and markets will be born as the city grows.","Fundar cidade se desbloqueia com 15 habitantes. Hospitais, escolas, polícia, bombeiros e mercados nascerão quando a cidade crescer.","Основание города разблокируется при 15 жителях. Больницы, школы, полиция, пожарные и рынки появятся по мере роста города."];
D["Lee tu primer reporte e invierte"]=["Read your first report and invest","Leia seu primeiro relatório e invista","Прочитайте первый отчёт и вложитесь"];
D["En Reportes, Nara analiza todo y te dice si toca salud, educación, defensa, comida u otro sector."]=["In Reports, Nara analyzes everything and tells you whether health, education, defense, food or another sector is due.","Em Relatórios, Nara analisa tudo e diz se toca saúde, educação, defesa, comida ou outro setor.","В отчётах Нара анализирует всё и скажет, пора ли вкладывать в здоровье, образование, оборону, еду или другую отрасль."];
D["Mira el sistema sin perder tu mundo"]=["See the system without losing your world","Veja o sistema sem perder seu mundo","Смотрите систему, не теряя свой мир"];
D["Aleja el zoom: las civilizaciones vecinas ya existían antes de ti; obsérvalas, copia su tecnología y defiende el tuyo."]=["Zoom out: the neighboring civilizations already existed before you; observe them, copy their technology and defend yours.","Afaste o zoom: as civilizações vizinhas já existiam antes de você; observe-as, copie sua tecnologia e defenda o seu.","Отдалите масштаб: соседние цивилизации существовали до вас; наблюдайте их, копируйте технологии и защищайте свой мир."];
D["Salud y hospitales"]=["Health and hospitals","Saúde e hospitais","Здоровье и больницы"];
D["Educación y universidades"]=["Education and universities","Educação e universidades","Образование и университеты"];
D["Policía y orden"]=["Police and order","Polícia e ordem","Полиция и порядок"];
D["Bomberos y emergencias"]=["Firefighters and emergencies","Bombeiros e emergências","Пожарные и чрезвычайные ситуации"];
D["Defensa planetaria"]=["Planetary defense","Defesa planetária","Планетарная оборона"];
D["Economía y trabajo"]=["Economy and work","Economia e trabalho","Экономика и работа"];
D["Comida y vivienda"]=["Food and housing","Comida e moradia","Еда и жильё"];
D["Tecnología y espacio"]=["Technology and space","Tecnologia e espaço","Технологии и космос"];
D["Fe y cultura"]=["Faith and culture","Fé e cultura","Вера и культура"];
D["Medio ambiente"]=["Environment","Meio ambiente","Окружающая среда"];
D["Humanoide"]=["Humanoid","Humanoide","Гуманоид"];
D["Alienígena grácil"]=["Graceful alien","Alienígena grácil","Грациозный инопланетянин"];
D["Reptiliano"]=["Reptilian","Reptiliano","Рептилоид"];
D["Aviar"]=["Avian","Aviar","Птичий"];
D["Insectoide"]=["Insectoid","Insetoide","Насекомоподобный"];
D["Cristalino"]=["Crystalline","Cristalino","Кристаллический"];
D["Acuático"]=["Aquatic","Aquático","Водный"];
D["Robótico amable"]=["Friendly robotic","Robótico amável","Дружелюбный робот"];
D["Memoria ancestral"]=["Ancestral memory","Memória ancestral","Память предков"];
D["Empatía profunda"]=["Deep empathy","Empatia profunda","Глубокая эмпатия"];
D["Manos artesanas"]=["Artisan hands","Mãos artesãs","Руки ремесленника"];
D["Olfato de tormentas"]=["Storm scent","Olfato de tempestades","Чутьё штормов"];
D["Visión nocturna"]=["Night vision","Visão noturna","Ночное зрение"];
D["Voz coral"]=["Choral voice","Voz coral","Хоровой голос"];
D["Raíces del mundo"]=["Roots of the world","Raízes do mundo","Корни мира"];
D["Corazón valiente"]=["Brave heart","Coração valente","Храброе сердце"];
D["Explorador"]=["Explorer","Explorador","Исследователь"];
D["Sabio"]=["Sage","Sábio","Мудрец"];
D["Protector"]=["Protector","Protetor","Защитник"];
D["Líder natural"]=["Natural leader","Líder natural","Прирождённый лидер"];
D["Sanador"]=["Healer","Curador","Целитель"];
D["Cerrar este exilio y caer al azar en un universo nuevo (no eliges planeta ni semilla)"]=["Close this exile and fall at random into a new universe (you choose neither planet nor seed)","Fechar este exílio e cair ao acaso em um universo novo (você não escolhe planeta nem semente)","Закрыть это изгнание и случайно упасть в новую вселенную (вы не выбираете ни планету, ни зерно)"];
D["Nuevo planeta"]=["New planet","Novo planeta","Новая планета"];
D["Preferencia al azar"]=["Random preference","Preferência ao acaso","Случайное предпочтение"];
D["En Historia no eliges planeta: elige tu apariencia y materialízate al azar"]=["In Story you don't choose a planet: choose your appearance and materialize at random","Na História você não escolhe planeta: escolha sua aparência e materialize-se ao acaso","В «Истории» вы не выбираете планету: выберите внешность и материализуйтесь случайно"];
D["Crear otro planeta con tu preferencia antes de que nazca el universo"]=["Create another planet with your preference before the universe is born","Criar outro planeta com sua preferência antes de o universo nascer","Создать другую планету по вашему предпочтению до рождения вселенной"];
D["Sortear tu preferencia de planeta antes de que nazca el universo"]=["Randomize your planet preference before the universe is born","Sortear sua preferência de planeta antes de o universo nascer","Случайно выбрать предпочтение планеты до рождения вселенной"];
D["— tu única elección al materializarte en Historia."]=["— your only choice when materializing in Story.","— sua única escolha ao se materializar na História.","— ваш единственный выбор при материализации в «Истории»."];
D["Caes al azar, tú primero"]=["You fall at random, you first","Você cai ao acaso, você primeiro","Вы падаете случайно, вы первый"];
D["— apareces solo y señalado en un planeta que no elegiste, el primero de ese mundo."]=["— you appear alone and marked on a planet you didn't choose, the first of that world.","— você aparece sozinho e assinalado em um planeta que não escolheu, o primeiro desse mundo.","— вы появляетесь в одиночестве и отмечены на планете, которую не выбирали, первый в том мире."];
D["Despierta el mundo"]=["Wake the world","Desperte o mundo","Пробудите мир"];
D["— moldea el terreno y siembra la primera vida desde cero."]=["— shape the terrain and seed the first life from zero.","— molde o terreno e semeie a primeira vida do zero.","— лепите рельеф и посейте первую жизнь с нуля."];
D["Elige tu preferencia"]=["Choose your preference","Escolha sua preferência","Выберите предпочтение"];
D["— tipo de planeta y biomas a tu gusto en este modo."]=["— planet type and biomes to your taste in this mode.","— tipo de planeta e biomas ao seu gosto neste modo.","— тип планеты и биомы по вашему вкусу в этом режиме."];
D["— El Primero, tu viva imagen, y tu apariencia en el Taller."]=["— The First, your living image, and your appearance in the Workshop.","— O Primeiro, sua viva imagem, e sua aparência na Oficina.","— Первый, ваш живой образ, и ваша внешность в мастерской."];
D["Ya estás en el planeta"]=["You are on the planet","Você já está no planeta","Вы уже на планете"];
D["— entras tú primero, solo y siempre señalado; luego moldea y siembra la primera vida."]=["— you enter first, alone and always marked; then shape and seed the first life.","— você entra primeiro, sozinho e sempre assinalado; depois molde e semeie a primeira vida.","— вы входите первым, в одиночестве и всегда отмечены; затем лепите и сейте первую жизнь."];
D["Despertar el planeta"]=["Wake the planet","Despertar o planeta","Пробудить планету"];
D["Moldea tu primer continente o isla"]=["Shape your first continent or island","Molde seu primeiro continente ou ilha","Вылепите первый континент или остров"];
D["Despierta el planeta: 7% de verde o 6% de océano vivo"]=["Wake the planet: 7% green or 6% living ocean","Desperte o planeta: 7% de verde ou 6% de oceano vivo","Пробудите планету: 7% зелени или 6% живого океана"];
D["Siembra vida hasta cubrir el 10% de la tierra de verde"]=["Seed life until 10% of the land is green","Semeie vida até cobrir 10% da terra de verde","Сейте жизнь, пока 10% суши не станет зелёной"];
D["Haz que nazcan animales terrestres"]=["Bring land animals into being","Faça nascer animais terrestres","Добейтесь рождения наземных животных"];
D["Completa la cadena alimentaria con depredadores"]=["Complete the food chain with predators","Complete a cadeia alimentar com predadores","Завершите пищевую цепь хищниками"];
D["Guía la evolución hasta la primera tribu"]=["Guide evolution to the first tribe","Guie a evolução até a primeira tribo","Ведите эволюцию к первому племени"];
D["Deja que funden su primera ciudad"]=["Let them found their first city","Deixe que fundem sua primeira cidade","Позвольте им основать первый город"];
D["Alcanza 3 ciudades en el mundo"]=["Reach 3 cities in the world","Alcance 3 cidades no mundo","Достигните 3 городов в мире"];
D["Llega a 1.000 habitantes"]=["Reach 1,000 inhabitants","Chegue a 1.000 habitantes","Достигните 1 000 жителей"];
D["Que una nación sobreviva a una gran tormenta"]=["Have a nation survive a great storm","Que uma nação sobreviva a uma grande tempestade","Пусть нация переживёт великий шторм"];
D["Que nazca una segunda generación heredando rasgos"]=["Have a second generation be born inheriting traits","Que nasça uma segunda geração herdando traços","Пусть родится второе поколение, унаследовав черты"];
D["Que las especies desbloqueen 3 adaptaciones a su ritmo"]=["Have species unlock 3 adaptations at their pace","Que as espécies desbloqueiem 3 adaptações no seu ritmo","Пусть виды разблокируют 3 адаптации в своём темпе"];
D["Que un habitante domestique un animal por su cuenta"]=["Have an inhabitant domesticate an animal on their own","Que um habitante domestique um animal por conta própria","Пусть житель сам приручит животное"];
D["Que una nación elija a su primer presidente"]=["Have a nation elect its first president","Que uma nação eleja seu primeiro presidente","Пусть нация выберет первого президента"];
D["Que una nación sea próspera y estable"]=["Have a nation be prosperous and stable","Que uma nação seja próspera e estável","Пусть нация станет процветающей и стабильной"];
D["Que la vida sobreviva a un evento rarísimo"]=["Have life survive a very rare event","Que a vida sobreviva a um evento raríssimo","Пусть жизнь переживёт редчайшее событие"];
D["Lleva una civilización hasta las estrellas"]=["Take a civilization to the stars","Leve uma civilização até as estrelas","Доведите цивилизацию до звёзд"];
D["Que dos especies hagan primer contacto entre mundos"]=["Have two species make first contact between worlds","Que duas espécies façam primeiro contato entre mundos","Пусть два вида установят первый контакт между мирами"];
D["Que dos especies comercien o se alíen y compartan tecnología"]=["Have two species trade or ally and share technology","Que duas espécies comerciem ou se aliem e compartilhem tecnologia","Пусть два вида торгуют или заключат союз и поделятся технологиями"];
D["Que una especie lance naves galácticas o nazca una federación"]=["Have a species launch galactic ships or a federation be born","Que uma espécie lance naves galácticas ou nasça uma federação","Пусть вид запустит галактические корабли или родится федерация"];
D["Que nazca una coalición o una especie se vuelva dominante"]=["Have a coalition be born or a species become dominant","Que nasça uma coalizão ou uma espécie se torne dominante","Пусть родится коалиция или вид станет доминирующим"];
D["Completa la red energética: civilización Tipo I"]=["Complete the energy network: Type I civilization","Complete a rede energética: civilização Tipo I","Завершите энергетическую сеть: цивилизация Типа I"];
D["Completa el enjambre estelar: civilización Tipo II"]=["Complete the stellar swarm: Type II civilization","Complete o enxame estelar: civilização Tipo II","Завершите звёздный рой: цивилизация Типа II"];
D["Sostén la red galáctica: civilización Tipo III"]=["Sustain the galactic network: Type III civilization","Sustente a rede galáctica: civilização Tipo III","Поддерживайте галактическую сеть: цивилизация Типа III"];
D["Despierta el Tipo IV: reabre el Umbral y vuelve a casa"]=["Awaken Type IV: reopen the Threshold and go back home","Desperte o Tipo IV: reabra o Umbral e volte para casa","Пробудите Тип IV: откройте Порог и вернитесь домой"];
D["Haz crecer tu pueblo hasta 15 habitantes"]=["Grow your people to 15 inhabitants","Faça seu povo crescer até 15 habitantes","Вырастите народ до 15 жителей"];
D["Lee tu primer reporte de Nara e invierte en un sector"]=["Read your first report from Nara and invest in a sector","Leia seu primeiro relatório de Nara e invista em um setor","Прочитайте первый отчёт Нары и вложитесь в отрасль"];
D["Moldear tierra"]=["Shape land","Moldar terra","Лепить землю"];
D["Ver evolución"]=["See evolution","Ver evolução","Смотреть эволюцию"];
D["Leer a Nara"]=["Read Nara","Ler Nara","Читать Нару"];
D["Crear mi diseño"]=["Create my design","Criar meu desenho","Создать мой дизайн"];
D["Elegir apariencia"]=["Choose appearance","Escolher aparência","Выбрать внешность"];
D["Pedir reporte a Nara"]=["Ask Nara for a report","Pedir relatório a Nara","Запросить отчёт у Нары"];
D["Ver mi sistema solar"]=["See my solar system","Ver meu sistema solar","Смотреть мою солнечную систему"];
D["Las leyes de tu mundo aún duermen en tu resonancia. Moldea y siembra con tus 3 habilidades: al despertar el planeta podrás ajustar mar, temperatura y lluvias."]=["Your world's laws still sleep in your resonance. Shape and seed with your 3 abilities: when the planet wakes you will be able to adjust sea, temperature and rainfall.","As leis do seu mundo ainda dormem na sua ressonância. Molde e semeie com suas 3 habilidades: ao despertar o planeta você poderá ajustar mar, temperatura e chuvas.","Законы вашего мира ещё спят в вашем резонансе. Лепите и сейте тремя способностями: когда планета проснётся, вы сможете настраивать море, температуру и дожди."];
/* ---- Cuenta y progreso en la nube (mv-36) ---- */
D["Cuenta"]=["Account", "Conta", "Аккаунт"];
D["Tu cuenta"]=["Your account", "Sua conta", "Ваш аккаунт"];
D["Mi cuenta"]=["My account", "Minha conta", "Мой аккаунт"];
D["Entrar"]=["Sign in", "Entrar", "Войти"];
D["Crear cuenta"]=["Create account", "Criar conta", "Создать аккаунт"];
D["Crear mi cuenta"]=["Create my account", "Criar minha conta", "Создать мой аккаунт"];
D["Entrar o crear cuenta"]=["Sign in or create account", "Entrar ou criar conta", "Войти или создать аккаунт"];
D["Cerrar cuenta"]=["Close account", "Fechar conta", "Закрыть аккаунт"];
D["Usuario"]=["Username", "Usuário", "Имя пользователя"];
D["Correo"]=["Email", "E-mail", "Почта"];
D["Contraseña"]=["Password", "Senha", "Пароль"];
D["Contraseña nueva"]=["New password", "Nova senha", "Новый пароль"];
D["Guardar contraseña nueva"]=["Save new password", "Salvar nova senha", "Сохранить новый пароль"];
D["Olvidé mi contraseña"]=["I forgot my password", "Esqueci minha senha", "Я забыл пароль"];
D["Guardar ahora"]=["Save now", "Salvar agora", "Сохранить сейчас"];
D["Cargar mi progreso"]=["Load my progress", "Carregar meu progresso", "Загрузить мой прогресс"];
D["Salir guardando"]=["Save and sign out", "Salvar e sair", "Сохранить и выйти"];
D["Tu nombre en el Umbral"]=["Your name in the Threshold", "Seu nome no Umbral", "Ваше имя в Пороге"];
D["Al menos 8 caracteres"]=["At least 8 characters", "Pelo menos 8 caracteres", "Не менее 8 символов"];
D["Cuenta y progreso en la nube"]=["Account and cloud progress", "Conta e progresso na nuvem", "Аккаунт и прогресс в облаке"];
D["Crea tu cuenta con tu correo y un usuario: tu progreso se guarda solo al jugar y al salir, y al volver tu universo sigue donde lo dejaste."]=["Create your account with your email and a username: your progress saves itself while you play and when you leave, and when you return your universe is right where you left it.", "Crie sua conta com seu e-mail e um usuário: seu progresso se salva sozinho ao jogar e ao sair, e ao voltar seu universo continua onde você deixou.", "Создайте аккаунт с почтой и именем пользователя: прогресс сохраняется сам во время игры и при выходе, а при возвращении ваша вселенная будет там, где вы её оставили."];
D["Tu usuario es único: así te conocerán otros exiliados. De 3 a 20 caracteres, sin espacios."]=["Your username is unique: that is how other exiles will know you. 3 to 20 characters, no spaces.", "Seu usuário é único: é assim que outros exilados vão te conhecer. De 3 a 20 caracteres, sem espaços.", "Ваше имя уникально: так вас будут знать другие изгнанники. От 3 до 20 символов, без пробелов."];
D["La nube aún no está conectada: falta crear el proyecto de Supabase y enlazarlo. Mientras tanto juegas como invitado y puedes descargar tu partida en Opciones; en cuanto se conecte, aquí crearás tu cuenta."]=["The cloud is not connected yet: the Supabase project still needs to be created and linked. Meanwhile you play as a guest and can download your game in Settings; once it is connected, you will create your account here.", "A nuvem ainda não está conectada: falta criar o projeto do Supabase e ligá-lo. Enquanto isso você joga como convidado e pode baixar sua partida em Opções; quando conectar, você criará sua conta aqui.", "Облако ещё не подключено: проект Supabase нужно создать и связать. Пока вы играете как гость и можете скачать партию в Настройках; когда подключение появится, здесь вы создадите аккаунт."];
D["Crea tu cuenta con correo y usuario: tu progreso se guarda solo al jugar y al salir, y al volver tu universo sigue donde lo dejaste."]=["Create your account with email and username: your progress saves itself while you play and when you leave, and when you return your universe is right where you left it.", "Crie sua conta com e-mail e usuário: seu progresso se salva sozinho ao jogar e ao sair, e ao voltar seu universo continua onde você deixou.", "Создайте аккаунт с почтой и именем пользователя: прогресс сохраняется сам во время игры и при выходе, а при возвращении ваша вселенная будет там, где вы её оставили."];
D["Tu progreso se guarda solo en la nube cada minuto y al salir."]=["Your progress saves itself to the cloud every minute and when you leave.", "Seu progresso se salva sozinho na nuvem a cada minuto e ao sair.", "Ваш прогресс сохраняется в облако каждую минуту и при выходе."];
D["Cuenta en la nube pendiente de conexión: podrás crear tu cuenta con correo y usuario, y tu progreso se guardará solo al jugar y al salir. Mientras tanto juegas como invitado y puedes descargar tu partida."]=["Cloud account pending connection: you will be able to create your account with email and username, and your progress will save itself while you play and when you leave. Meanwhile you play as a guest and can download your game.", "Conta na nuvem aguardando conexão: você poderá criar sua conta com e-mail e usuário, e seu progresso se salvará sozinho ao jogar e ao sair. Enquanto isso você joga como convidado e pode baixar sua partida.", "Облачный аккаунт ожидает подключения: вы сможете создать аккаунт с почтой и именем пользователя, и прогресс будет сохраняться сам во время игры и при выходе. Пока вы играете как гость и можете скачать партию."];
D["Sin cuenta en este dispositivo: crea tu cuenta o entra para que tu progreso se guarde solo en la nube, cada minuto y al salir."]=["No account on this device: create your account or sign in so your progress saves itself to the cloud, every minute and when you leave.", "Sem conta neste dispositivo: crie sua conta ou entre para seu progresso se salvar sozinho na nuvem, a cada minuto e ao sair.", "На этом устройстве нет аккаунта: создайте аккаунт или войдите, чтобы прогресс сохранялся в облако каждую минуту и при выходе."];
D["Guardando tu progreso en la nube…"]=["Saving your progress to the cloud…", "Salvando seu progresso na nuvem…", "Сохраняем ваш прогресс в облако…"];
D["Progreso guardado en tu cuenta"]=["Progress saved to your account", "Progresso salvo na sua conta", "Прогресс сохранён в вашем аккаунте"];
D["Progreso cargado: tu universo sigue donde lo dejaste."]=["Progress loaded: your universe is right where you left it.", "Progresso carregado: seu universo continua onde você deixou.", "Прогресс загружен: ваша вселенная там, где вы её оставили."];
D["Correo o contraseña incorrectos. Revisa y vuelve a entrar."]=["Wrong email or password. Check and sign in again.", "E-mail ou senha incorretos. Confira e entre de novo.", "Неверная почта или пароль. Проверьте и войдите снова."];
D["Ese correo ya tiene cuenta. Entra con tu contraseña o recupérala."]=["That email already has an account. Sign in with your password or recover it.", "Esse e-mail já tem conta. Entre com sua senha ou recupere-a.", "У этой почты уже есть аккаунт. Войдите с паролем или восстановите его."];
D["Ese usuario ya existe: elige otro nombre de usuario."]=["That username already exists: choose another username.", "Esse usuário já existe: escolha outro nome de usuário.", "Такое имя уже существует: выберите другое."];
D["La contraseña necesita al menos 8 caracteres."]=["The password needs at least 8 characters.", "A senha precisa de pelo menos 8 caracteres.", "Паролю нужно не менее 8 символов."];
D["Escribe un correo válido, por ejemplo tu@correo.com."]=["Enter a valid email, for example you@email.com.", "Escreva um e-mail válido, por exemplo voce@email.com.", "Введите действительную почту, например vy@pochta.com."];
D["Un momento…"]=["One moment…", "Um momento…", "Один момент…"];
D["Cuenta: entrar o crear cuenta"]=["Account: sign in or create account","Conta: entrar ou criar conta","Аккаунт: войти или создать аккаунт"];
/* ---- Correcciones QA v57: ayuda táctil, legales e invitado ---- */
D["Un dedo: girar o pintar · Pellizco: zoom · Dos dedos: girar con cualquier poder · Doble toque: acercarte · Mantén pulsado: conocer un lugar"]=["One finger: rotate or paint · Pinch: zoom · Two fingers: rotate with any power · Double tap: zoom in · Press and hold: learn about a place","Um dedo: girar ou pintar · Pinça: zoom · Dois dedos: girar com qualquer poder · Toque duplo: aproximar · Mantenha pressionado: conhecer um lugar","Один палец: вращать или рисовать · Щипок: масштаб · Два пальца: вращать с любой силой · Двойное касание: приблизить · Удерживайте: узнать о месте"];
D["Un dedo gira el planeta · pellizco para zoom · doble toque para acercarte a un punto"]=["One finger rotates the planet · pinch to zoom · double tap to zoom into a point","Um dedo gira o planeta · pinça para zoom · toque duplo para aproximar de um ponto","Один палец вращает планету · щипок — масштаб · двойное касание приближает к точке"];
D["Más"]=["More","Mais","Ещё"];
D["Mapa"]=["Map","Mapa","Карта"];
D["Ver más"]=["See more","Ver mais","Показать ещё"];
D["Ver menos"]=["See less","Ver menos","Свернуть"];
D["Invitado"]=["Guest","Convidado","Гость"];
D["Juegas como invitado. La nube aún no está conectada, así que todavía no hay cuenta ni guardado en la nube: descarga tu partida en Opciones para continuarla después."]=["You are playing as a guest. The cloud is not connected yet, so there is no account or cloud saving yet: download your game in Settings to continue it later.","Você joga como convidado. A nuvem ainda não está conectada, então ainda não há conta nem salvamento na nuvem: baixe sua partida em Opções para continuar depois.","Вы играете как гость. Облако ещё не подключено, поэтому аккаунта и облачного сохранения пока нет: скачайте партию в Настройках, чтобы продолжить позже."];
D["Juegas como invitado en este dispositivo. Crea tu cuenta o entra para que tu progreso se guarde solo en la nube, cada minuto y al salir."]=["You are playing as a guest on this device. Create your account or sign in so your progress saves itself to the cloud, every minute and when you leave.","Você joga como convidado neste dispositivo. Crie sua conta ou entre para seu progresso se salvar sozinho na nuvem, a cada minuto e ao sair.","Вы играете как гость на этом устройстве. Создайте аккаунт или войдите, чтобы прогресс сохранялся в облако каждую минуту и при выходе."];
D["Juegas como invitado: sin cuenta no hay guardado en la nube. Descarga la partida para continuarla días o semanas después."]=["You are playing as a guest: without an account there is no cloud saving. Download your game to continue it days or weeks later.","Você joga como convidado: sem conta não há salvamento na nuvem. Baixe a partida para continuar dias ou semanas depois.","Вы играете как гость: без аккаунта нет облачного сохранения. Скачайте партию, чтобы продолжить через несколько дней или недель."];
D["Privacidad"]=["Privacy","Privacidade","Конфиденциальность"];
D["Política de privacidad"]=["Privacy policy","Política de privacidade","Политика конфиденциальности"];
D["Términos"]=["Terms","Termos","Условия"];
D["Términos y condiciones"]=["Terms and conditions","Termos e condições","Условия использования"];
D["Condiciones de compra"]=["Purchase terms","Condições de compra","Условия покупки"];
D["Reembolsos"]=["Refunds","Reembolsos","Возвраты"];
D["Política de reembolsos"]=["Refund policy","Política de reembolsos","Политика возвратов"];
D["Aviso legal"]=["Legal notice","Aviso legal","Правовая информация"];
D["Invitado · descargar partida"]=["Guest · download game","Convidado · baixar partida","Гость · скачать игру"];
var IDX={en:0,pt:1,ru:2};
function dictLookup(text){
  var row=D[text];
  if(!row) return null;
  return row[IDX[lang]];
}
/* Patrones para textos con nombres o cifras dentro */
var PATTERNS=[
 {re:/^★ (.+) está al nivel máximo de evolución$/,
  fn:function(m){return {en:"★ "+m[1]+" is at the maximum evolution level",
    pt:"★ "+m[1]+" está no nível máximo de evolução",
    ru:"★ "+m[1]+" — на максимальном уровне эволюции"}[lang];}},
 {re:/^(.+) está al nivel máximo de evolución$/,
  fn:function(m){return {en:m[1]+" is at the maximum evolution level",
    pt:m[1]+" está no nível máximo de evolução",
    ru:m[1]+" — на максимальном уровне эволюции"}[lang];}},
 {re:/^★ Nivel máximo de evolución · (.+) hab\.$/,
  fn:function(m){return {en:"★ Maximum evolution level · "+m[1]+" inhab.",
    pt:"★ Nível máximo de evolução · "+m[1]+" hab.",
    ru:"★ Максимальный уровень эволюции · "+m[1]+" жит."}[lang];}},
 {re:/^(.+) · nivel (\d+)\/(\d+) · (.+) hab\.$/,
  fn:function(m){var age=dictLookup(m[1])||m[1];
    return {en:age+" · level "+m[2]+"/"+m[3]+" · "+m[4]+" inhab.",
    pt:age+" · nível "+m[2]+"/"+m[3]+" · "+m[4]+" hab.",
    ru:age+" · уровень "+m[2]+"/"+m[3]+" · "+m[4]+" жит."}[lang];}},
 {re:/^Pincel ([\d.,]+)°$/,
  fn:function(m){return {en:"Brush "+m[1]+"°",pt:"Pincel "+m[1]+"°",
    ru:"Кисть "+m[1]+"°"}[lang];}},
 {re:/^Año ([\d.,]+)$/,
  fn:function(m){return {en:"Year "+m[1],pt:"Ano "+m[1],ru:"Год "+m[1]}[lang];}},
 {re:/^(.+): ([\d.,]+) hab\.$/,
  fn:function(m){var k=dictLookup(m[1])||m[1];
    return {en:k+": "+m[2]+" inhab.",pt:k+": "+m[2]+" hab.",
    ru:k+": "+m[2]+" жит."}[lang];}},
 {re:/^([\d.,]+) de fe$/,
  fn:function(m){return {en:m[1]+" faith",pt:m[1]+" de fé",ru:m[1]+" веры"}[lang];}},
 {re:/^Fe: ([\d.,]+)$/,
  fn:function(m){return {en:"Faith: "+m[1],pt:"Fé: "+m[1],ru:"Вера: "+m[1]}[lang];}},
 {re:/^Tienda del Umbral\. Tienes ([\d.,]+) de Esencia$/,
  fn:function(m){return {en:"Threshold Shop. You have "+m[1]+" Essence",
    pt:"Loja do Umbral. Você tem "+m[1]+" de Essência",
    ru:"Магазин Порога. У вас "+m[1]+" эссенции"}[lang];}},
 {re:/^Tienda del Umbral\. Tienes ([\d.,]+) de Esencia$/,
  fn:function(m){return {en:"Threshold Shop. You have "+m[1]+" Essence",
    pt:"Loja do Umbral. Você tem "+m[1]+" de Essência",
    ru:"Магазин Порога. У вас "+m[1]+" эссенции"}[lang];}},
 {re:/^Sesión de (.+): progreso guardado en la nube a las (.+)\. Se sigue guardando solo cada minuto y al salir\.$/,
  fn:function(m){return {en:"Signed in as "+m[1]+": progress saved to the cloud at "+m[2]+". It keeps saving itself every minute and when you leave.",
    pt:"Sessão de "+m[1]+": progresso salvo na nuvem às "+m[2]+". Continua se salvando sozinho a cada minuto e ao sair.",
    ru:"Вы вошли как "+m[1]+": прогресс сохранён в облако в "+m[2]+". Он продолжает сохраняться каждую минуту и при выходе."}[lang];}},
 {re:/^Progreso guardado en tu cuenta a las (.+)\.$/,
  fn:function(m){return {en:"Progress saved to your account at "+m[1]+".",
    pt:"Progresso salvo na sua conta às "+m[1]+".",
    ru:"Прогресс сохранён в вашем аккаунте в "+m[1]+"."}[lang];}},
 {re:/^Nivel ([\d]+) de ([\d]+)$/,
  fn:function(m){return {en:"Level "+m[1]+" of "+m[2],
    pt:"Nível "+m[1]+" de "+m[2],ru:"Уровень "+m[1]+" из "+m[2]}[lang];}}
];
/* Frases para sustituir dentro de textos dinámicos largos:
   claves con espacio o de 6+ letras, de la más larga a la más
   corta, respetando límites de palabra. Los nombres propios
   no coinciden con ninguna clave. */
var PHRASES=Object.keys(D).filter(function(k){
  return k.length>=6&&/[A-Za-zÁÉÍÓÚáéíóúñÑ]/.test(k)&&
    k.indexOf(":")<0&&k.indexOf("«")<0;
}).sort(function(a,b){return b.length-a.length;});
var LETTER=/[A-Za-zÀ-ÿА-Яа-яЁё]/;
function replacePhrase(text,from,to){
  var out="",i=0,idx;
  while((idx=text.indexOf(from,i))>=0){
    var before=idx>0?text[idx-1]:"",after=text[idx+from.length]||"";
    if(!LETTER.test(before)&&!LETTER.test(after)){
      out+=text.slice(i,idx)+to; i=idx+from.length;
    }else{ out+=text.slice(i,idx+1); i=idx+1; }
  }
  return out+text.slice(i);
}
/* Inverso para titulares cortos ya traducidos por otro módulo
   (p. ej. el título de un pliegue creado con el idioma inicial):
   permite volver a español o saltar a otro idioma. */
var REV={};
Object.keys(D).forEach(function(k){
  if(k.length>48) return;
  D[k].forEach(function(v){
    if(v&&!D[v]&&!REV[v]) REV[v]=k;
  });
});
var cache=new Map();
function translate(text){
  if(!text) return text;
  var trimmed=text.trim();
  if(!trimmed||!/[\p{L}]/u.test(trimmed)) return text;
  if(lang==="es"){
    return REV[trimmed]?text.replace(trimmed,REV[trimmed]):text;
  }
  var hit=cache.get(trimmed);
  if(hit!==undefined) return text.replace(trimmed,hit);
  var out=dictLookup(trimmed);
  if(out===null&&REV[trimmed]) out=dictLookup(REV[trimmed]);
  if(out===null){
    for(var i=0;i<PATTERNS.length;i++){
      var m=trimmed.match(PATTERNS[i].re);
      if(m){ out=PATTERNS[i].fn(m); break; }
    }
  }
  if(out===null){
    /* Solo se intenta la sustitución si el texto parece español */
    if(/[áéíóúñ¿¡]|(^|\s)(de|la|el|los|las|una|con|para|por|tu|tus|en|y|que|se|al|del)(\s|$)/i.test(trimmed)){
      out=trimmed;
      for(var j=0;j<PHRASES.length;j++){
        var key=PHRASES[j];
        if(out.indexOf(key)>=0)
          out=replacePhrase(out,key,D[key][IDX[lang]]);
        var low=key.charAt(0).toLowerCase()+key.slice(1);
        if(low!==key&&out.indexOf(low)>=0){
          var t=D[key][IDX[lang]];
          out=replacePhrase(out,low,t.charAt(0).toLowerCase()+t.slice(1));
        }
      }
      /* Sin frases híbridas: si tras sustituir sigue mandando el
         español, se deja la frase original limpia hasta que su
         traducción completa entre en el diccionario. */
      var markers=(out.match(/(^|\s)(de|la|el|los|las|una|un|con|para|por|tu|tus|en|y|que|se|al|del|su|sus|es|aún|cuando|hasta|desde)(\s|$|[.,;:])/gi)||[]).length;
      if(markers>=3) out=trimmed;
    }else out=trimmed;
  }
  if(cache.size>6000) cache.clear();
  cache.set(trimmed,out);
  return text.replace(trimmed,out);
}

/* ---- Aplicación al DOM, guardando el original español ---- */
var originals=new WeakMap();   /* nodo de texto -> original */
var written=new WeakMap();     /* nodo de texto -> último valor nuestro */
var attrOriginals=new WeakMap(); /* elemento -> {attr: original} */
var applying=false;
function skipNode(node){
  var el=node.parentElement;
  while(el){
    var tag=el.tagName;
    if(tag==="SCRIPT"||tag==="STYLE"||tag==="TEXTAREA"||
       el.hasAttribute("data-no-i18n")) return true;
    el=el.parentElement;
  }
  return false;
}
function applyTextNode(node){
  if(skipNode(node)) return;
  var orig=originals.get(node);
  if(orig===undefined){ orig=node.nodeValue; originals.set(node,orig); }
  var next=translate(orig);
  if(node.nodeValue!==next){
    applying=true; node.nodeValue=next; applying=false;
  }
  written.set(node,next);
}
var ATTRS=["title","aria-label","placeholder","alt"];
function applyAttrs(el){
  if(el.hasAttribute&&el.hasAttribute("data-no-i18n")) return;
  var store=attrOriginals.get(el);
  ATTRS.forEach(function(attr){
    if(!el.hasAttribute||!el.hasAttribute(attr)) return;
    if(!store){ store={}; attrOriginals.set(el,store); }
    if(store[attr]===undefined) store[attr]=el.getAttribute(attr);
    var next=translate(store[attr]);
    if(el.getAttribute(attr)!==next){
      applying=true; el.setAttribute(attr,next); applying=false;
    }
  });
}
function applyTree(root){
  if(!root) return;
  if(root.nodeType===3){ applyTextNode(root); return; }
  if(root.nodeType!==1&&root.nodeType!==9) return;
  if(root.nodeType===1) applyAttrs(root);
  var walker=document.createTreeWalker(root,
    NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
  var node;
  while((node=walker.nextNode())){
    if(node.nodeType===3) applyTextNode(node);
    else applyAttrs(node);
  }
}
var observer=new MutationObserver(function(mutations){
  if(applying) return;
  for(var i=0;i<mutations.length;i++){
    var mu=mutations[i];
    if(mu.type==="characterData"){
      var node=mu.target;
      if(written.get(node)!==node.nodeValue){
        /* El juego escribió texto nuevo: es el nuevo original */
        originals.set(node,node.nodeValue);
        applyTextNode(node);
      }
    }else if(mu.type==="attributes"){
      var el=mu.target,store=attrOriginals.get(el);
      var val=el.getAttribute(mu.attributeName);
      if(store&&store[mu.attributeName]!==undefined&&
         translate(store[mu.attributeName])===val) continue;
      if(store) delete store[mu.attributeName];
      applyAttrs(el);
    }else{
      for(var j=0;j<mu.addedNodes.length;j++)
        applyTree(mu.addedNodes[j]);
    }
  }
});

/* ---- Selector: Opciones → Idioma, y atajo en el inicio ---- */
function langButtonsHTML(){
  return LANGS.map(function(code){
    return '<button type="button" data-lang-btn="'+code+'" '+
      'aria-pressed="'+(code===lang)+'" data-no-i18n>'+
      LANG_NAMES[code]+'</button>';
  }).join("");
}
function buildSelectors(){
  var dialog=document.getElementById("settingsDialog");
  if(dialog&&!document.getElementById("langSection")){
    var section=document.createElement("div");
    section.className="set-section"; section.id="langSection";
    section.innerHTML='<h3>Idioma</h3>'+
      '<div class="set-row col"><div class="set-text">'+
      '<h4>Idioma del juego</h4>'+
      '<p>Elige el idioma de la interfaz. Los nombres de tus '+
      'ciudades, naciones y seres se quedan como nacieron.</p></div>'+
      '<div class="seg" role="group" aria-label="Idioma del juego" '+
      'style="flex-wrap:wrap">'+langButtonsHTML()+'</div></div>';
    var card=dialog.querySelector(".dialog-card");
    var head=dialog.querySelector(".dialog-head");
    if(card&&head&&head.nextSibling) card.insertBefore(section,head.nextSibling);
    else if(card) card.appendChild(section);
  }
  var utilities=document.querySelector(".overlay-utilities");
  if(utilities&&!document.getElementById("langQuick")){
    var quick=document.createElement("div");
    quick.id="langQuick";
    quick.setAttribute("role","group");
    quick.setAttribute("aria-label","Idioma del juego");
    quick.style.cssText="display:flex;gap:6px;flex-wrap:wrap;"+
      "justify-content:center;margin-top:10px";
    quick.innerHTML=LANGS.map(function(code){
      return '<button type="button" class="ghost-btn" '+
        'data-lang-btn="'+code+'" data-no-i18n '+
        'aria-pressed="'+(code===lang)+'" '+
        'style="padding:6px 12px;font-size:.85rem">'+
        LANG_NAMES[code]+'</button>';
    }).join("");
    utilities.parentNode.insertBefore(quick,utilities.nextSibling);
  }
  document.querySelectorAll("[data-lang-btn]").forEach(function(btn){
    if(btn.__mvLangBound) return;
    btn.__mvLangBound=true;
    btn.addEventListener("click",function(){
      setLang(btn.getAttribute("data-lang-btn"),true);
    });
  });
}
function syncButtons(){
  document.querySelectorAll("[data-lang-btn]").forEach(function(btn){
    var on=btn.getAttribute("data-lang-btn")===lang;
    btn.setAttribute("aria-pressed",String(on));
    btn.classList.toggle("on",on);
    if(btn.closest&&btn.closest("#langQuick")){
      btn.style.outline=on?"2px solid var(--accent,#7dd3fc)":"";
      btn.style.fontWeight=on?"700":"";
    }
  });
}
function setLang(code,announce){
  if(LANGS.indexOf(code)<0) return;
  lang=code; window.MV_LANG=code; cache.clear();
  document.documentElement.lang=code;
  document.title=TITLES[code];
  applyTree(document.body);
  syncButtons();
  try{
    document.dispatchEvent(new CustomEvent("mv-lang",
      {detail:{lang:code}}));
  }catch(e){}
  if(announce&&typeof window.toast==="function"){
    var msg={es:"Idioma: Español",en:"Language: English",
      pt:"Idioma: Português",ru:"Язык: Русский"}[code];
    window.toast(msg);
  }
}
window.MVLang={
  get lang(){return lang;},
  set:setLang,
  t:function(text){ return translate(text); },
  names:LANG_NAMES
};
function init(){
  buildSelectors();
  document.documentElement.lang=lang;
  document.title=TITLES[lang];
  applyTree(document.body);
  syncButtons();
  observer.observe(document.body,{
    childList:true,subtree:true,characterData:true,
    attributes:true,attributeFilter:ATTRS
  });
}
if(document.readyState==="loading")
  document.addEventListener("DOMContentLoaded",init);
else init();
})();
