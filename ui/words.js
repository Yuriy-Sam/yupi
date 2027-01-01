/* Перевод: русский | сербский (латиница, иекавица) | английский. По строке на текст. */
const WORDS=String.raw`
Разделы|Odjeljci|Sections
Главная|Početna|Home
Программы|Programi|Apps
Календарь|Kalendar|Calendar
Заметки|Bilješke|Notes
Новости|Vijesti|News
Погода и курсы|Vrijeme i kursevi|Weather and rates
PDF и файлы|PDF i fajlovi|PDF and files
Админ|Admin|Admin
Буфер и скриншот|Klipbord i snimak|Clipboard and capture
Система|Sistem|System
Корзина|Korpa|Trash
Настройки|Podešavanja|Settings
Программа, сайт или запрос|Program, sajt ili pretraga|App, site or search
Найти или запустить|Pronađi ili pokreni|Find or launch
Быстрая запись|Brzi unos|Quick note
Записать|Zapiši|Write
Сайты|Sajtovi|Sites
Все|Sve|All
Видео|Video|Video
Общение|Društvo|Social
Работа|Posao|Work
ИИ|AI|AI
Покупки|Kupovina|Shopping
Справка|Korisno|Reference
Разное|Razno|Other
Изменить|Izmijeni|Edit
Добавить сайт|Dodaj sajt|Add site
Адрес, например ya.ru|Adresa, na primjer vijesti.me|Address, e.g. bbc.com
Адрес сайта|Adresa sajta|Site address
Название|Naziv|Name
Название сайта|Naziv sajta|Site name
Категория|Kategorija|Category
Сохранить|Sačuvaj|Save
Отмена|Otkaži|Cancel
Наборы программ|Setovi programa|App sets
Пр|Fa|Fi
Проводник|Fajlovi|File Explorer
Терминал|Terminal|Terminal
Предыдущий месяц|Prethodni mjesec|Previous month
Текущий месяц|Tekući mjesec|Current month
Следующий месяц|Sljedeći mjesec|Next month
Пн|Pon|Mon
Вт|Uto|Tue
Ср|Sri|Wed
Чт|Čet|Thu
Пт|Pet|Fri
Сб|Sub|Sat
Вс|Ned|Sun
Дела|Obaveze|To-do
Завтра|Sutra|Tomorrow
Сегодня|Danas|Today
сегодня|danas|today
Напоминание и правка|Podsjetnik i izmjena|Reminder and edit
Удалить дело|Obriši obavezu|Delete task
Завтра 15:00 позвонить|Sutra 15:00 pozvati|Tomorrow 15:00 call
Новое дело|Nova obaveza|New task
Добавить|Dodaj|Add
Погода|Vrijeme|Weather
Подгорица|Podgorica|Podgorica
Облачно|Oblačno|Cloudy
Сег|Dan|Now
Ясно|Vedro|Clear
Дождь|Kiša|Rain
Курсы|Kursevi|Rates
Курсы к валюте|Kursevi prema valuti|Rates against currency
Конвертер|Konvertor|Converter
Технологии|Tehnologija|Technology
Экономика|Ekonomija|Economy
Город|Grad|City
Спорт|Sport|Sport
Музыка|Muzika|Music
Громкость программ|Jačina po programu|App volume
Утренний эфир|Jutarnji program|Morning show
Дорога к морю|Put do mora|Road to the sea
Горный воздух|Planinski vazduh|Mountain air
Предыдущий трек|Prethodna pjesma|Previous track
Следующий трек|Sljedeća pjesma|Next track
Пауза|Pauza|Pause
Играть|Pusti|Play
Громкость|Jačina|Volume
Открыть|Otvori|Open
Все серверы и сайты отвечают|Svi serveri i sajtovi odgovaraju|All servers and sites respond
Макет: события, погода, курсы, новости, музыка и серверы здесь для примера.|Maketa: događaji, vrijeme, kursevi, vijesti, muzika i serveri su samo primjer.|Mock-up: events, weather, rates, news, music and servers are examples.
Фильтр|Filter|Filter
Фильтр программ|Filter programa|Filter apps
Выбрать программы|Izaberi programe|Choose apps
Наборы|Setovi|Sets
Одно нажатие открывает все программы и сайты набора|Jedan klik otvara sve programe i sajtove iz seta|One click opens every app and site in the set
Изменить набор|Izmijeni set|Edit set
+ Новый набор|+ Novi set|+ New set
Интернет|Internet|Internet
Утилиты|Alati|Utilities
Ка|Ka|Ca
Калькулятор|Kalkulator|Calculator
Бл|Bl|No
Блокнот|Blok za pisanje|Notepad
Монтаж|Montaža|Editing
Отдых|Odmor|Leisure
Такой программы нет в списке.|Tog programa nema na spisku.|No such app in the list.
Выбери программы в разделе «Программы»|Izaberi programe u odjeljku „Programi“|Choose apps in the Apps section
Месяц|Mjesec|Month
Неделя|Nedjelja|Week
Назад|Nazad|Back
Вперёд|Naprijed|Forward
Новое событие|Novi događaj|New event
Завтра 15:00 стоматолог|Sutra 15:00 zubar|Tomorrow 15:00 dentist
Обзор проекта|Pregled projekta|Project review
Звонок в банк|Poziv banci|Call the bank
Планёрка|Kratki sastanak|Stand-up
Созвон с командой|Poziv s timom|Team call
Стоматолог|Zubar|Dentist
Встреча с клиентом|Sastanak s klijentom|Client meeting
День рождения|Rođendan|Birthday
Обед с Аней|Ručak s Anjom|Lunch with Anya
Отчёт за месяц|Mjesečni izvještaj|Monthly report
Спортзал|Teretana|Gym
Концерт|Koncert|Concert
Свободный день|Slobodan dan|Free day
Заголовки для примера. В программе они придут из RSS-лент, которые ты выберешь.|Naslovi su primjer. U programu stižu iz RSS izvora koje izabereš.|Sample headlines. In the app they come from the RSS feeds you choose.
Новая заметка|Nova bilješka|New note
Поиск|Pretraga|Search
Поиск по заметкам|Pretraga bilješki|Search notes
Заголовок|Naslov|Title
Удалить|Obriši|Delete
Текст заметки|Tekst bilješke|Note text
Сохраняется автоматически|Čuva se automatski|Saved automatically
Без названия|Bez naziva|Untitled
Ничего не найдено|Nema rezultata|Nothing found
Идеи для Yupi|Ideje za Yupi|Ideas for Yupi
Оплатить интернет|Platiti internet|Pay for internet
Продлить страховку|Produžiti osiguranje|Renew insurance
Забрать посылку|Preuzeti paket|Pick up the parcel
Список пуст|Spisak je prazan|The list is empty
Страницы, размер, пароль|Strane, veličina, lozinka|Pages, size, password
Подпись и сканы|Potpis i skenovi|Signing and scans
Подпись, номера, текст со скана|Potpis, brojevi, tekst sa skena|Signature, numbers, text from scans
Word, Excel, PDF, картинки|Word, Excel, PDF, slike|Word, Excel, PDF, images
Картинки|Slike|Images
Формат, размер, фон|Format, veličina, pozadina|Format, size, background
Видео и звук|Video i zvuk|Video and audio
Формат, сжатие, MP3|Format, kompresija, MP3|Format, compression, MP3
Файлы и архивы|Fajlovi i arhive|Files and archives
Имена, дубликаты, ZIP|Imena, duplikati, ZIP|Names, duplicates, ZIP
QR-коды|QR kodovi|QR codes
Создать и прочитать|Napravi i pročitaj|Create and read
Объединить|Spoji|Merge
Несколько файлов в один|Više fajlova u jedan|Several files into one
Страницы мышкой|Strane mišem|Arrange pages
Переставить, повернуть, удалить|Premjesti, okreni, obriši|Move, rotate, delete
Разделить и извлечь|Podijeli i izdvoji|Split and extract
Взять нужные страницы|Uzmi potrebne strane|Take the pages you need
Сжать|Smanji|Compress
Уменьшить размер файла|Smanji veličinu fajla|Make the file smaller
Повернуть|Okreni|Rotate
Весь файл или часть|Cijeli fajl ili dio|Whole file or part
Поставить пароль|Postavi lozinku|Add password
Открывать только по паролю|Otvaranje samo uz lozinku|Open only with a password
Снять пароль|Ukloni lozinku|Remove password
Нужен действующий пароль|Potrebna je važeća lozinka|Needs the current password
Файлы склеятся в том порядке, в котором стоят в списке.|Fajlovi se spajaju redom kao na spisku.|Files are joined in the order shown in the list.
Файлы|Fajlovi|Files
Перетащи файлы сюда|Prevuci fajlove ovdje|Drop files here
Выбрать файлы|Izaberi fajlove|Choose files
Выбрать файл|Izaberi fajl|Choose a file
Стоп|Stop|Stop
Исходные файлы не меняются, результат появится рядом с ними|Originalni fajlovi se ne mijenjaju, rezultat se čuva pored njih|Your originals stay as they are; the result is saved next to them
График курса за 30 дней|Grafik kursa za 30 dana|30-day rate chart
Сумма|Iznos|Amount
Введи сумму|Unesi iznos|Enter an amount
Из валюты|Iz valute|From currency
В валюту|U valutu|To currency
Поменять местами|Zamijeni|Swap
Погода на 7 дней|Vrijeme za 7 dana|7-day weather
Курсы и прогноз для примера.|Kursevi i prognoza su primjer.|Sample rates and forecast.
Максимум|Najviše|High
Минимум|Najniže|Low
Мониторинг|Nadzor|Monitoring
Сроки SSL и доменов|Rokovi SSL i domena|SSL and domain expiry
Подключения|Konekcije|Connections
Подключение|Konekcija|Connection
Сеть|Mreža|Network
Команды|Komande|Commands
Команда|Komanda|Command
Последние 24 проверки|Posljednje 24 provjere|Last 24 checks
Работает|Radi|Up
Не отвечает|Ne odgovara|Down
Медленно|Sporo|Slow
Ещё не проверялся|Još nije provjereno|Not checked yet
Проверки идут, пока Yupi запущен. Уведомление приходит после двух неудач подряд.|Provjere rade dok je Yupi pokrenut. Obavještenje stiže poslije dva neuspjeha zaredom.|Checks run while Yupi is open. You are notified after two failures in a row.
Серверы, сроки и ответы сети здесь для примера. Калькулятор подсетей уже считает.|Serveri, rokovi i mrežni odgovori su primjer. Kalkulator podmreža već radi.|Servers, dates and network replies are examples. The subnet calculator already works.
История|Istorija|History
Шаблоны|Šabloni|Templates
Шаблонов пока нет|Još nema šablona|No templates yet
Скриншот|Snimak ekrana|Screenshot
Поиск в истории|Pretraga istorije|Search history
Закрепить|Zakači|Pin
Копировать|Kopiraj|Copy
Скопированное из KeePassXC сюда не попадает.|Ono što kopiraš iz KeePassXC ne čuva se ovdje.|Anything copied from KeePassXC is not kept here.
Готовые тексты|Gotovi tekstovi|Ready-made texts
Новый шаблон|Novi šablon|New template
Стрелка|Strelica|Arrow
Рамка|Okvir|Box
Текст|Tekst|Text
Скрыть|Sakrij|Hide
Отменить|Poništi|Undo
Распознать текст|Prepoznaj tekst|Read text
Пример скриншота|Primjer snimka ekrana|Sample screenshot
Текст на скриншоте|Tekst na snimku|Text on the screenshot
Рисуй прямо на картинке: выбери инструмент и потяни мышкой|Crtaj direktno na slici: izaberi alat i prevuci mišem|Draw on the picture: choose a tool and drag
Нагрузка|Opterećenje|Load
Процессор|Procesor|Processor
Память|Memorija|Memory
Диск C:|Disk C:|Drive C:
Диск D:|Disk D:|Drive D:
Общая громкость|Glavna jačina|Main volume
Таймер|Tajmer|Timer
Старт|Start|Start
Показатели и громкость для примера. Таймер работает.|Podaci i jačina su primjer. Tajmer radi.|Sample figures and volume. The timer works.
Очистить корзину|Isprazni korpu|Empty trash
Очистить корзину?|Isprazniti korpu?|Empty the trash?
Корзина пуста|Korpa je prazna|The trash is empty
Удалённые заметки, дела, сайты и наборы хранятся здесь 30 дней|Obrisane bilješke, obaveze, sajtovi i setovi čuvaju se ovdje 30 dana|Deleted notes, tasks, sites and sets stay here for 30 days
Всё, что в ней лежит, удалится навсегда.|Sve iz korpe biće trajno obrisano.|Everything in it will be deleted for good.
Язык и вид|Jezik i izgled|Language and look
Как в Windows|Kao Windows|Match Windows
Светлая|Svijetla|Light
Тёмная|Tamna|Dark
Город для погоды|Grad za prognozu|City for weather
Город не выбран|Grad nije izabran|No city chosen
Аккаунт|Nalog|Account
Вход не выполнен. С аккаунтом Google данные одинаковые на работе и дома.|Nema prijave. Uz Google nalog podaci su isti na poslu i kod kuće.|Not signed in. With a Google account your data is the same at work and at home.
Войти через Google|Prijavi se preko Googlea|Sign in with Google
Закрыть программу|Zatvori program|Close the app
Сменить аккаунт|Promijeni nalog|Switch account
Сменить аккаунт?|Promijeniti nalog?|Switch account?
Выбрать аккаунт|Izaberi nalog|Choose account
Выйти из аккаунта|Odjavi se|Sign out
Данные Yupi с этого компьютера объединятся с данными нового аккаунта. В Google Drive прежнего аккаунта они тоже останутся.|Yupi podaci sa ovog računara spojiće se sa podacima novog naloga. Ostaju i na Google Driveu prethodnog naloga.|Yupi data on this computer will be merged with the new account's data. It also stays in the previous account's Google Drive.
Синхронизация остановится, события этого аккаунта исчезнут из Yupi. Данные Yupi останутся на компьютере и в Google Drive.|Sinhronizacija se zaustavlja, a događaji ovog naloga nestaju iz Yupi-ja. Yupi podaci ostaju na računaru i na Google Driveu.|Sync stops and this account's events disappear from Yupi. Yupi data stays on this computer and in Google Drive.
Не удалось выйти из аккаунта|Odjava nije uspjela|Couldn't sign out
Ты вышел из аккаунта|Odjava je uspjela|You're signed out
В готовой программе закроется окно|U gotovom programu zatvara se prozor|In the finished app this closes the window
Копия и синхронизация|Kopija i sinhronizacija|Backup and sync
Резервная копия|Rezervna kopija|Backup
Копий пока нет|Još nema kopija|No backups yet
Восстановить|Vrati|Restore
Создать|Napravi|Create
Нужен вход в аккаунт|Potrebna je prijava|Sign-in needed
Синхронизировать|Sinhronizuj|Sync
Синхронизировать раздел «Админ»|Sinhronizuj odjeljak „Admin“|Sync the Admin section
Календари и обновления|Kalendari i ažuriranja|Calendars and updates
Google Календарь|Google kalendar|Google Calendar
Подключить|Poveži|Connect
Проверка при запуске|Provjera pri pokretanju|Checked at start-up
Проверить|Provjeri|Check
Блоки на главной|Blokovi na početnoj|Home page blocks
Курсы валют|Kursevi valuta|Exchange rates
Просмотр дизайна|Pregled dizajna|Design preview
Окна, которые в программе появляются сами. Этот блок есть только в макете.|Prozori koji se u programu pojavljuju sami. Ovaj blok postoji samo u maketi.|Windows that appear on their own in the app. This block exists only in the mock-up.
Первый запуск|Prvo pokretanje|First run
Напоминание|Podsjetnik|Reminder
Сервер упал|Server je pao|Server down
Обновление|Ažuriranje|Update
Погода, курсы и новости|Vrijeme, kursevi i vijesti|Weather, rates and news
Всё загружено|Sve je učitano|All loaded
Загрузка|Učitavanje|Loading
Нет интернета|Nema interneta|No internet
Ошибка|Greška|Error
Пусто|Prazno|Empty
Перетаскивай миниатюры, поворачивай и убирай лишние страницы.|Prevlači sličice, okreći i uklanjaj suvišne strane.|Drag the thumbnails, rotate and remove pages you don't need.
Сохранить PDF|Sačuvaj PDF|Save PDF
Сохранит нужные страницы или каждую страницу отдельно.|Čuva izabrane strane ili svaku stranu zasebno.|Saves the pages you need, or every page separately.
Что сделать|Šta uraditi|What to do
Взять страницы|Uzmi strane|Take pages
Каждую страницу отдельно|Svaku stranu zasebno|Every page separately
Страницы|Strane|Pages
Страница|Strana|Page
Извлечь|Izdvoji|Extract
Уменьшит размер за счёт картинок внутри файла.|Smanjuje veličinu tako što sažima slike u fajlu.|Shrinks the images inside the file.
Сжатие|Kompresija|Compression
Среднее|Srednja|Medium
Слабое, лучше качество|Slaba, bolji kvalitet|Light, better quality
Сильное, меньше размер|Jaka, manji fajl|Strong, smaller file
Повернёт весь файл или отдельные страницы.|Okreće cijeli fajl ili pojedine strane.|Rotates the whole file or single pages.
Поворот|Okretanje|Rotation
Вправо на 90°|Udesno za 90°|Right 90°
Влево на 90°|Ulijevo za 90°|Left 90°
На 180°|Za 180°|180°
Пусто: все|Prazno: sve|Empty: all
Если пароль забыть, восстановить файл нельзя.|Ako zaboraviš lozinku, fajl se ne može vratiti.|If you forget the password, the file cannot be recovered.
Пароль|Lozinka|Password
Защитить|Zaštiti|Protect
Сохранит копию файла без пароля.|Čuva kopiju fajla bez lozinke.|Saves a copy without the password.
Скан в PDF с поиском|Sken u PDF s pretragom|Scan to searchable PDF
Подпись или печать|Potpis ili pečat|Signature or stamp
Вставить картинку подписи|Ubaci sliku potpisa|Insert a signature image
Текст или дата|Tekst ili datum|Text or date
Строка в нужном месте|Red na željenom mjestu|A line where you need it
Номера страниц|Brojevi strana|Page numbers
Пронумеровать файл|Numeriši fajl|Number the file
Водяной знак|Vodeni žig|Watermark
Бледный текст по диагонали|Blijed tekst dijagonalno|Faint diagonal text
Скан или фото превратится в PDF, где работают поиск и копирование.|Sken ili fotografija postaje PDF u kojem rade pretraga i kopiranje.|Turns a scan or photo into a PDF you can search and copy from.
Язык|Jezik|Language
Русский и английский|Ruski i engleski|Russian and English
Сербский латиницей и английский|Srpski latinicom i engleski|Serbian (Latin) and English
Сербский кириллицей и английский|Srpski ćirilicom i engleski|Serbian (Cyrillic) and English
Все сразу, медленнее|Svi odjednom, sporije|All at once, slower
Результат|Rezultat|Result
PDF с поиском|PDF s pretragom|Searchable PDF
Только текст|Samo tekst|Text only
Распознать|Prepoznaj|Recognise
Сфотографируй подпись на белой бумаге: фон уберётся сам. Это картинка, а не электронная подпись.|Fotografiši potpis na bijelom papiru: pozadina se uklanja sama. Ovo je slika, a ne elektronski potpis.|Photograph your signature on white paper; the background is removed. This is an image, not an electronic signature.
Картинка подписи|Slika potpisa|Signature image
Выбрать картинку|Izaberi sliku|Choose an image
Место|Mjesto|Position
Внизу справа|Dolje desno|Bottom right
Внизу по центру|Dolje u sredini|Bottom centre
Внизу слева|Dolje lijevo|Bottom left
Вверху справа|Gore desno|Top right
Вверху по центру|Gore u sredini|Top centre
Вверху слева|Gore lijevo|Top left
По центру|U sredini|Centre
Ширина, % страницы|Širina, % strane|Width, % of page
Белый фон|Bijela pozadina|White background
Убрать|Ukloni|Remove
Оставить|Zadrži|Keep
Пусто: последняя|Prazno: posljednja|Empty: last page
Поставить|Postavi|Place
Напишет строку на странице.|Upisuje red teksta na stranu.|Writes a line of text on the page.
Подгорица, 27.12.2026|Podgorica, 27.12.2026.|Podgorica, 27/12/2026
Размер букв|Veličina slova|Letter size
Добавить текст|Dodaj tekst|Add text
Поставит номер на каждой странице.|Stavlja broj na svaku stranu.|Puts a number on every page.
Вид|Izgled|Style
Пронумеровать|Numeriši|Add numbers
Например «Черновик» или «Копия» на каждой странице.|Na primjer „Nacrt“ ili „Kopija“ na svakoj strani.|For example “Draft” or “Copy” on every page.
Черновик|Nacrt|Draft
Заметность|Vidljivost|Visibility
Бледный|Blijed|Faint
Средний|Srednji|Medium
Яркий|Jak|Strong
Добавить знак|Dodaj žig|Add watermark
Office в PDF|Office u PDF|Office to PDF
PDF в Word|PDF u Word|PDF to Word
Чтобы править текст|Za izmjenu teksta|To edit the text
PDF в картинки|PDF u slike|PDF to images
PNG или JPG|PNG ili JPG|PNG or JPG
PDF в текст|PDF u tekst|PDF to text
Файл .txt|Fajl .txt|A .txt file
Картинки в PDF|Slike u PDF|Images to PDF
Все в один файл|Sve u jedan fajl|All in one file
Переведёт документы в PDF через установленный Office.|Pretvara dokumente u PDF pomoću instaliranog Officea.|Converts documents to PDF using your installed Office.
Перевести в PDF|Pretvori u PDF|Convert to PDF
Откроет PDF через Word и сохранит документ. Сложная вёрстка может сдвинуться. Может занять до минуты.|Otvara PDF u Wordu i čuva dokument. Složen prelom može da se pomjeri. Može trajati do jednog minuta.|Opens the PDF in Word and saves a document. Complex layouts may shift. Can take up to a minute.
Перевести в Word|Pretvori u Word|Convert to Word
Каждая страница станет отдельной картинкой.|Svaka strana postaje posebna slika.|Every page becomes its own image.
Формат|Format|Format
Чёткость|Oštrina|Sharpness
Обычная, 150 dpi|Obična, 150 dpi|Normal, 150 dpi
Для печати, 300 dpi|Za štampu, 300 dpi|For print, 300 dpi
Для экрана, 96 dpi|Za ekran, 96 dpi|For screen, 96 dpi
Сделать картинки|Napravi slike|Make images
Достанет текст из PDF. Для сканов возьми «Распознать текст».|Izdvaja tekst iz PDF-a. Za skenove koristi „Prepoznaj tekst“.|Extracts text from a PDF. For scans use “Read text”.
Достать текст|Izdvoji tekst|Extract text
Соберёт картинки в один PDF по порядку.|Spaja slike redom u jedan PDF.|Joins images into one PDF in order.
A4 с полями|A4 s marginama|A4 with margins
По размеру картинки|Po veličini slike|Match image size
Собрать PDF|Napravi PDF|Make PDF
Сменить формат|Promijeni format|Change format
Уменьшить|Smanji sliku|Resize
Для почты и сайта|Za poštu i sajt|For email and web
Обрезать|Isijeci|Crop
Выделить область мышкой|Označi dio mišem|Select an area
Убрать фон|Ukloni pozadinu|Remove background
Человек или предмет|Osoba ili predmet|A person or an object
Удалить личные данные|Obriši lične podatke|Remove personal data
Место и дата съёмки|Mjesto i datum snimanja|Where and when it was taken
Понимает фото с iPhone (HEIC), WebP, TIFF и другие форматы.|Podržava fotografije sa iPhonea (HEIC), WebP, TIFF i druge formate.|Reads iPhone photos (HEIC), WebP, TIFF and other formats.
В какой формат|U koji format|Convert to
ICO, значок|ICO, ikona|ICO, icon
Качество|Kvalitet|Quality
Хорошее|Dobar|Good
Максимальное|Najbolji|Best
Меньше размер|Manji fajl|Smaller file
Конвертировать|Pretvori|Convert
Уменьшит до нужного размера, пропорции сохранятся.|Smanjuje na željenu veličinu i čuva proporcije.|Reduces to the size you need and keeps proportions.
Длинная сторона, пикселей|Duža strana, piksela|Long side, pixels
Обведи нужную часть. Если файлов несколько, та же область вырежется из каждого.|Označi željeni dio. Ako ima više fajlova, isti dio se siječe iz svakog.|Select the part you need. With several files, the same area is cut from each.
Пропорции|Proporcije|Proportions
Любые|Bilo koje|Any
Квадрат 1:1|Kvadrat 1:1|Square 1:1
Лучше всего получается с одним чётким предметом.|Najbolje radi s jednim jasnim predmetom.|Works best with one clear subject.
Вместо фона|Umjesto pozadine|Replace with
Прозрачный|Providno|Transparent
Белый|Bijelo|White
Уберёт из фото координаты, дату и модель телефона.|Uklanja koordinate, datum i model telefona sa fotografije.|Removes coordinates, date and phone model from the photo.
Очистить|Očisti|Clean
Сжать видео|Smanji video|Compress video
Чтобы отправить в чат|Za slanje u četu|To send in a chat
Достать звук|Izdvoji zvuk|Extract audio
MP3 из видео|MP3 iz videa|MP3 from video
Вырезать фрагмент|Isijeci dio|Cut a clip
От и до|Od i do|From and to
Уменьшит размер видео. Длинное может обрабатываться несколько минут.|Smanjuje video. Dugačak može da traje nekoliko minuta.|Makes a video smaller. A long one may take several minutes.
480p, самое маленькое|480p, najmanji|480p, smallest
MP4 открывается почти везде. GIF подходит для коротких видео.|MP4 se otvara skoro svuda. GIF je za kratke snimke.|MP4 opens almost anywhere. GIF suits short clips.
WebM, медленнее|WebM, sporije|WebM, slower
Работает и для смены формата музыки.|Radi i za promjenu formata muzike.|Also changes the format of music files.
Сохранит только нужный кусок.|Čuva samo željeni dio.|Saves only the part you need.
Начало|Početak|Start
Конец|Kraj|End
Пусто: до конца|Prazno: do kraja|Empty: to the end
Вырезать|Isijeci dio|Cut
Переименовать много|Preimenuj više|Rename many
По шаблону|Po šablonu|By template
Найти дубликаты|Nađi duplikate|Find duplicates
Одинаковые файлы|Isti fajlovi|Identical files
Собрать в ZIP|Spakuj u ZIP|Make a ZIP
Несколько файлов в архив|Više fajlova u arhivu|Several files into an archive
Распаковать ZIP|Raspakuj ZIP|Unpack a ZIP
В отдельную папку|U poseban folder|Into its own folder
{n} это номер, {name} старое имя. Здесь меняются сами файлы, но действие можно отменить.|{n} je broj, {name} staro ime. Ovdje se mijenjaju sami fajlovi, ali radnja može da se poništi.|{n} is the number, {name} the old name. This changes the files themselves, but you can undo it.
Шаблон|Šablon|Template
Отпуск {n}|Odmor {n}|Holiday {n}
Начать с номера|Počni od broja|Start from number
Переименовать|Preimenuj|Rename
Меняются сами файлы|Mijenjaju se sami fajlovi|The files themselves change
Проверит папку со всеми вложенными. Ничего не удаляет, только показывает.|Provjerava folder i sve podfoldere. Ništa ne briše, samo prikazuje.|Checks a folder and its subfolders. Deletes nothing, only shows.
Папка|Folder|Folder
Выбрать папку|Izaberi folder|Choose a folder
Искать|Traži|Search
Файлы не удаляются|Fajlovi se ne brišu|No files are deleted
Архив появится рядом с первым файлом.|Arhiva se čuva pored prvog fajla.|The archive is saved next to the first file.
Имя архива|Ime arhive|Archive name
Как у первого файла|Kao prvi fajl|Same as the first file
Собрать архив|Napravi arhivu|Make archive
Содержимое появится в папке рядом с архивом.|Sadržaj se pojavljuje u folderu pored arhive.|The contents appear in a folder next to the archive.
Распаковать|Raspakuj|Unpack
Создать QR|Napravi QR|Create QR
Из ссылки или текста|Od linka ili teksta|From a link or text
Прочитать QR|Pročitaj QR|Read QR
С фото или скриншота|Sa fotografije ili snimka|From a photo or screenshot
Картинка сохранится в папку «Загрузки».|Slika se čuva u folderu „Preuzimanja“.|The image is saved to Downloads.
Текст или ссылка|Tekst ili link|Text or link
SVG, для печати|SVG, za štampu|SVG, for print
Найдёт на картинке QR-код или штрихкод и покажет, что в нём.|Pronalazi QR ili bar-kod na slici i pokazuje šta sadrži.|Finds a QR code or barcode in the picture and shows its contents.
Прочитать|Pročitaj|Read
Домен|Domen|Domain
Напомню за 30 и за 7 дней до окончания.|Podsjetiću te 30 i 7 dana prije isteka.|You get a reminder 30 and 7 days before expiry.
RDP и SSH одним нажатием|RDP i SSH jednim klikom|RDP and SSH in one click
Пароли остаются в KeePassXC, здесь только адрес и имя пользователя.|Lozinke ostaju u KeePassXC, ovdje su samo adresa i korisničko ime.|Passwords stay in KeePassXC; only the address and user name are here.
Трассировка|Putanja|Traceroute
Порт|Port|Port
Подсети|Podmreže|Subnets
Мой IP|Moj IP|My IP
Адрес|Adresa|Address
Поиск команды|Pretraga komandi|Search commands
Yupi только копирует команды и сам их не выполняет.|Yupi samo kopira komande i ne izvršava ih.|Yupi only copies commands; it never runs them.
Ответ от|Odgovor od|Reply from
мс|ms|ms
Потерь нет|Nema gubitaka|No loss
в среднем|prosjek|average
открыт|otvoren|open
закрыт|zatvoren|closed
Регистратор|Registrar|Registrar
До|Do|Until
Маска|Maska|Mask
Адреса|Adrese|Addresses
Устройств|Uređaja|Hosts
Внешний|Javni|Public
Локальный|Lokalni|Local
Шлюз|Ruter|Gateway
Напиши адрес так|Upiši adresu ovako|Write the address like this
Сервер или сайт|Server ili sajt|Server or site
Закрыть|Zatvori|Close
Что проверять|Šta provjeravati|What to check
Сервер|Server|Server
Сайт|Sajt|Site
Тип|Tip|Type
Набор|Set|Set
Например: Монтаж|Na primjer: Montaža|For example: Editing
Что открывать, по порядку|Šta otvoriti, redom|What to open, in order
Выше|Gore|Up
Ниже|Dolje|Lower
Программа или сайт|Program ili sajt|App or site
Кинопоиск|Kinopoisk|Kinopoisk
Википедия|Vikipedija|Wikipedia
Переводчик|Prevodilac|Translate
Карты|Mape|Maps
Новый набор|Novi set|New set
Пока пусто|Još prazno|Nothing here yet
Дело|Obaveza|Task
Дата|Datum|Date
Время|Sat|Time
Повтор|Ponavljanje|Repeat
Не повторять|Ne ponavljaj|Don't repeat
Каждый день|Svaki dan|Every day
Каждую неделю|Svake nedjelje|Every week
Каждый месяц|Svakog mjeseca|Every month
Каждый год|Svake godine|Every year
Напомнить|Podsjeti|Remind
Не напоминать|Bez podsjetnika|No reminder
В момент начала|Na početku|At the start
За 10 минут|10 minuta prije|10 minutes before
За 1 час|1 sat prije|1 hour before
За 1 день|1 dan prije|1 day before
Место или ссылка на встречу|Mjesto ili link za sastanak|Place or meeting link
Событие|Događaj|Event
Шаблон текста|Šablon teksta|Text template
Программы на компьютере|Programi na računaru|Apps on this computer
Поиск программы|Pretraga programa|Search apps
Отметь те, что нужны на главной|Označi one koji ti trebaju na početnoj|Tick the ones you want on the home page
Готово|Gotovo|Done
Привет! Это Yupi|Zdravo! Ovo je Yupi|Hi! This is Yupi
Программы, сайты, календарь и файлы в одном окне. Выбери язык:|Programi, sajtovi, kalendar i fajlovi u jednom prozoru. Izaberi jezik:|Apps, sites, calendar and files in one window. Choose a language:
Дальше|Dalje|Next
Войди через Google|Prijavi se preko Googlea|Sign in with Google
Вход нужен для календаря и чтобы данные были одинаковыми на работе и дома.|Prijava je potrebna za kalendar i da podaci budu isti na poslu i kod kuće.|Sign in to use your calendar and keep the same data at work and at home.
Пароль Yupi не видит: вход откроется в браузере|Yupi ne vidi lozinku: prijava se otvara u pregledaču|Yupi never sees your password: sign-in opens in the browser
Пропустить|Preskoči|Skip
Заметка|Bilješka|Note
Мысль, ссылка, номер…|Misao, link, broj…|A thought, a link, a number…
Текст записи|Tekst unosa|Entry text
Enter сохраняет, Esc закрывает|Enter čuva, Esc zatvara|Enter saves, Esc closes
Через 10 минут|Za 10 minuta|In 10 minutes
Понятно|U redu|Got it
backup не отвечает|backup ne odgovara|backup is down
Две проверки подряд без ответа|Dvije provjere zaredom bez odgovora|Two checks in a row without a reply
Запуск наборов стал быстрее|Setovi se brže pokreću|Sets open faster
Новый вид недели в календаре|Novi prikaz nedjelje u kalendaru|New week view in the calendar
Исправлены мелкие ошибки|Ispravljene sitne greške|Small fixes
Перед установкой Yupi сделает копию данных|Yupi prije instalacije pravi kopiju podataka|Yupi backs up your data before installing
Обновить|Ažuriraj|Update
Обновить курсы|Osvježi kurseve|Refresh rates
Обновить новости|Osvježi vijesti|Refresh news
Не удалось обновить|Osvježavanje nije uspjelo|Couldn't refresh
Новости обновлены|Vijesti su osvježene|News refreshed
Курсы обновлены|Kursevi su osvježeni|Rates refreshed
Погода и курсы обновлены|Vrijeme i kursevi su osvježeni|Weather and rates refreshed
В готовой программе данные загрузятся заново|U gotovom programu podaci se ponovo učitavaju|In the finished app this reloads the data
Восстановить из копии?|Vratiti iz kopije?|Restore from a backup?
Текущие данные сначала сохранятся в отдельную копию.|Trenutni podaci se prvo čuvaju u posebnoj kopiji.|Your current data is saved to a separate backup first.
Выйти из аккаунта?|Odjaviti se?|Sign out?
Завтра 15:00 позвонить в банк|Sutra 15:00 pozvati banku|Tomorrow 15:00 call the bank
Дату и время можно писать прямо в тексте|Datum i vrijeme možeš upisati u tekst|You can type the date and time in the text
Где ты и какие валюты нужны?|Gdje si i koje valute ti trebaju?|Where are you, and which currencies?
Для погоды и курсов. Потом можно поменять.|Za prognozu i kurseve. Možeš promijeniti kasnije.|For weather and rates. You can change it later.
Основная валюта|Glavna valuta|Main currency
EUR, евро|EUR, evro|EUR, euro
USD, доллар|USD, dolar|USD, dollar
Что показать на главной?|Šta prikazati na početnoj?|What goes on the home page?
Отметь программы, которыми пользуешься каждый день.|Označi programe koje koristiš svaki dan.|Tick the apps you use every day.
Юпи, всё готово!|Jupi, sve je spremno!|Yippee, all set!
Нажми Ctrl+K, чтобы найти что угодно, и Ctrl+Shift+Пробел, чтобы быстро записать мысль.|Pritisni Ctrl+K da nađeš bilo šta, a Ctrl+Shift+razmaknica da brzo zapišeš misao.|Press Ctrl+K to find anything and Ctrl+Shift+Space to jot down a thought.
Начать|Počni|Start
Показать нечего. Попробую снова, когда связь появится.|Nema šta da se prikaže. Pokušaću ponovo kad se veza vrati.|Nothing to show. It will retry when you are back online.
Не удалось загрузить|Učitavanje nije uspjelo|Couldn't load
Источник не ответил.|Izvor nije odgovorio.|The source did not reply.
Повторить|Pokušaj ponovo|Retry
Выбери источники в настройках.|Izaberi izvore u podešavanjima.|Choose sources in Settings.
Вернуть|Vrati nazad|Put back
Удалить навсегда|Obriši trajno|Delete for good
Введи адрес: логотип и название подставятся сами|Upiši adresu: logo i naziv se popunjavaju sami|Enter the address; logo and name fill in on their own
Ищу логотип и название…|Tražim logo i naziv…|Looking for the logo and name…
Выбери логотип или букву|Izaberi logo ili slovo|Choose a logo or a letter
Логотип не нашёлся, будет буква|Logo nije nađen, biće slovo|No logo found, a letter is used
Логотип загрузится в самой программе|Logo se učitava u samom programu|The logo loads in the app itself
Буква вместо логотипа|Slovo umjesto logoa|Letter instead of a logo
Проверь адрес сайта|Provjeri adresu sajta|Check the site address
Добавь первый сайт|Dodaj prvi sajt|Add your first site
Запустить|Pokreni|Launch
Запуск|Pokrećem|Launching
Сохранено|Sačuvano|Saved
Удалено|Obrisano|Deleted
Скопировано|Kopirano|Copied
Не удалось скопировать|Kopiranje nije uspjelo|Couldn't copy
Возвращено|Vraćeno|Put back
Дело в корзине|Obaveza je u korpi|Task moved to trash
Заметка в корзине|Bilješka je u korpi|Note moved to trash
Набор в корзине|Set je u korpi|Set moved to trash
Событие удалено|Događaj je obrisan|Event deleted
Нужны название и хотя бы одна программа|Potreban je naziv i bar jedan program|Add a name and at least one app
Нужны название и дата|Potrebni su naziv i datum|Add a name and a date
Конец должен быть позже начала|Kraj mora biti poslije početka|The end must be after the start
Заполни все поля|Popuni sva polja|Fill in every field
Время вышло|Vrijeme je isteklo|Time is up
В готовой программе начнётся установка|U gotovom programu počinje instalacija|In the finished app this starts the update
В готовой программе сохранится файл копии|U gotovom programu čuva se fajl kopije|In the finished app this saves a backup file
В готовой программе откроется выбор файла|U gotovom programu otvara se izbor fajla|In the finished app this opens a file picker
В готовой программе начнётся синхронизация|U gotovom programu počinje sinhronizacija|In the finished app this starts syncing
В готовой программе откроется вход Google|U gotovom programu otvara se Google prijava|In the finished app this opens Google sign-in
В готовой программе откроется вход Microsoft|U gotovom programu otvara se Microsoft prijava|In the finished app this opens Microsoft sign-in
В готовой программе текст попадёт в буфер|U gotovom programu tekst ide u klipbord|In the finished app the text goes to the clipboard
В готовой программе картинка сохранится|U gotovom programu slika se čuva|In the finished app this saves the picture
В готовой программе картинка попадёт в буфер|U gotovom programu slika ide u klipbord|In the finished app the picture goes to the clipboard
Файлы обрабатывает сама программа, в макете это не работает|Fajlove obrađuje sam program, u maketi to ne radi|Files are handled by the app itself; this doesn't work in the mock-up
Часть файлов не подходит для этого инструмента|Neki fajlovi ne odgovaraju ovom alatu|Some files don't suit this tool
Нужна хотя бы одна страница|Potrebna je bar jedna strana|At least one page is needed
Имена изменены|Imena su promijenjena|Names changed
Прежние имена возвращены|Stara imena su vraćena|Old names restored
Не удалось вернуть имена|Imena nije moguće vratiti|Couldn't restore the names
Файл уже удалён или перемещён|Fajl je već obrisan ili premješten|The file has been deleted or moved
Показать в папке|Prikaži u folderu|Show in folder
Показать|Prikaži|Show
Работаю…|Radim…|Working…
Останавливаю…|Zaustavljam…|Stopping…
Открываю страницы…|Otvaram strane…|Opening pages…
Левее|Lijevo|Move left
Правее|Desno|Move right
Убрать страницу|Ukloni stranu|Remove page
Картинка для обрезки|Slika za isijecanje|Image to crop
Не удалось открыть картинку|Sliku nije moguće otvoriti|Couldn't open the image
Не получилось, попробуй ещё раз|Nije uspjelo, pokušaj ponovo|That didn't work, try again
Выделено|Označeno|Selected
защищён паролем|zaštićen lozinkom|password-protected
не удалось прочитать|nije moguće pročitati|couldn't be read
нужно хотя бы два файла|potrebna su bar dva fajla|at least two files are needed
файл защищён паролем, сначала сними пароль|fajl je zaštićen, prvo ukloni lozinku|the file has a password, remove it first
напиши страницы так: 1-3, 5, 8-|upiši strane ovako: 1-3, 5, 8-|write pages like this: 1-3, 5, 8-
файл уже сжат, меньше не получится|fajl je već sažet, ne može manje|the file is already compressed
видео уже сжато, меньше не получится|video je već sažet, ne može manje|the video is already compressed
в файле нет текста, похоже, это скан|u fajlu nema teksta, izgleda da je sken|there is no text in the file, it looks like a scan
введи пароль|upiši lozinku|enter a password
на файле нет пароля|fajl nema lozinku|the file has no password
пароль не подошёл|lozinka nije tačna|wrong password
размер должен быть от 16 до 20000 пикселей|veličina mora biti od 16 do 20000 piksela|the size must be 16 to 20000 pixels
этот тип файла не подходит|ovaj tip fajla ne odgovara|this file type doesn't fit
файл не найден|fajl nije nađen|file not found
нет доступа к файлу или папке|nema pristupa fajlu ili folderu|no access to the file or folder
остановлено|zaustavljeno|stopped
текст не распознан|tekst nije prepoznat|no text recognised
выбери картинку с подписью или печатью|izaberi sliku potpisa ili pečata|choose an image of a signature or stamp
картинка с подписью пустая|slika potpisa je prazna|the signature image is empty
напиши текст|upiši tekst|enter some text
напиши текст водяного знака|upiši tekst vodenog žiga|enter the watermark text
нужна хотя бы одна страница|potrebna je bar jedna strana|at least one page is needed
в файле нет нужной дорожки|u fajlu nema potrebnog zapisa|the file has no such track
FFmpeg не смог обработать файл|FFmpeg nije uspio da obradi fajl|FFmpeg couldn't process the file
это не видео|ovo nije video|this is not a video
время пиши так: 1:30 или 0:01:30|vrijeme upiši ovako: 1:30 ili 0:01:30|write the time like this: 1:30 or 0:01:30
конец должен быть позже начала|kraj mora biti poslije početka|the end must be after the start
выдели мышкой область на картинке|označi mišem dio slike|select an area of the image
область слишком маленькая|dio je premali|the area is too small
имена повторяются, добавь {n}|imena se ponavljaju, dodaj {n}|names repeat, add {n}
файл занят другой программой, имена не изменены|fajl koristi drugi program, imena nijesu promijenjena|a file is in use, names were not changed
выбери папку|izaberi folder|choose a folder
одинаковых файлов нет|nema istih fajlova|no identical files
архив повреждён|arhiva je oštećena|the archive is damaged
архив с паролем не поддерживается|arhiva s lozinkom nije podržana|password-protected archives aren't supported
на диске не хватит места|nema dovoljno mjesta na disku|not enough disk space
напиши текст или ссылку|upiši tekst ili link|enter text or a link
слишком длинный текст|tekst je predugačak|the text is too long
код не найден|kod nije nađen|no code found
Свободное место на дисках|Slobodan prostor na diskovima|Free disk space
Кто занял порт|Ko koristi port|What is using the port
Последние ошибки системы|Posljednje sistemske greške|Latest system errors
Самые большие папки|Najveći folderi|Largest folders
Журнал службы|Dnevnik servisa|Service log
Срок SSL-сертификата|Rok SSL sertifikata|SSL certificate expiry
Тон фона|Ton pozadine|Background tone
Песочный|Pijesak|Sand
Молочный|Mlijeko|Milk
Персиковый|Breskva|Peach
Погода сейчас|Vrijeme sada|Weather now
По часам|Po satima|By the hour
Часы|Sati|Hours
Дни|Dani|Days
День|Dan|Day
Сейчас|Sada|Now
Небо|Nebo|Sky
Температура|Temperatura|Temperature
Подробнее|Detaljnije|Details
Гроза|Grmljavina|Thunderstorm
Местами облачно|Djelimično oblačno|Partly cloudy
Ясная ночь|Vedra noć|Clear night
Облачность|Oblačnost|Cloud cover
Ветер|Vjetar|Wind
Влажность|Vlažnost|Humidity
м/с|m/s|m/s
мм|mm|mm
км|km|km
гПа|hPa|hPa
до|do|to
Дождь с|Kiša od|Rain from
Дождя сегодня не будет|Danas neće biti kiše|No rain today
Почти всё небо|Skoro cijelo nebo|Almost the whole sky
Часть неба|Dio neba|Part of the sky
Небо чистое|Nebo je vedro|The sky is clear
Осадки|Padavine|Precipitation
Осадки за 24 часа|Padavine za 24 sata|Next 24 hours
Осадки, мм|Padavine, mm|Rain, mm
Вероятность|Vjerovatnoća|Chance
Вероятность дождя|Vjerovatnoća kiše|Chance of rain
Ветер, м/с|Vjetar, m/s|Wind, m/s
Южный|Južni|South
порывы|naleti|gusts
Точка росы|Tačka rose|Dew point
Давление|Pritisak|Pressure
Падает|Opada|Falling
Видимость|Vidljivost|Visibility
Хорошая|Dobra|Good
УФ-индекс|UV indeks|UV index
Низкий|Nizak|Low
Воздух|Vazduh|Air
Хороший|Dobar|Good
Солнце|Sunce|Sun
Восход и закат|Izlazak i zalazak|Sunrise and sunset
Черногория|Crna Gora|Montenegro
Украина|Ukrajina|Ukraine
Мир|Svijet|World
Вчера|Juče|Yesterday
ещё|još|also
Новостей нет|Nema vijesti|No news
Источники|Izvori|Sources
Новый источник|Novi izvor|New source
Тема|Tema|Topic
Скрывать новости со словами|Sakrij vijesti s riječima|Hide news containing
В готовой программе Yupi сам найдёт ленту и значок сайта.|U gotovom programu Yupi sam nalazi izvor i ikonicu sajta.|In the finished app Yupi finds the feed and the site icon itself.
Настоящие заголовки, снимок от 27 декабря. В готовой программе ленты обновляются сами.|Pravi naslovi, snimak od 27. decembra. U gotovom programu vijesti se same osvježavaju.|Real headlines, a snapshot from 27 December. In the finished app the feeds update themselves.
Популярное за сегодня|Najčitanije danas|Most read today
просмотров|pregleda|views
комментариев|komentara|comments
Колонки|Zvučnici|Speakers
Наушники|Slušalice|Headphones
Куда выводить звук|Gdje ide zvuk|Sound output
Радио|Radio|Radio
Кнопки музыки|Dugmad za muziku|Music buttons
Подойдёт ссылка на плейлист, канал или радио. Пустая строка убирает кнопку.|Može link na plejlistu, kanal ili radio. Prazan red uklanja dugme.|Use a link to a playlist, channel or radio. An empty row removes the button.
Нужны название и ссылка, которая начинается с https://|Potrebni su naziv i link koji počinje sa https://|Enter a name and a link that starts with https://
Музыка не играет|Muzika ne svira|No music playing
Ссылка|Link|Link
Подпись в письме|Potpis u poruci|Email signature
Встреча в 14:00, второй этаж|Sastanak u 14:00, drugi sprat|Meeting at 14:00, second floor
ул. Примерная, 12|Primjer ulica 12|12 Example Street
Остальные|Ostalo|Other
Снег|Snijeg|Snow
Туман|Magla|Fog
Снег с|Snijeg od|Snow from
Сутки без дождя|24 sata bez kiše|No rain for 24 h
Северный|Sjeverni|North
Северо-восточный|Sjeveroistočni|Northeast
Восточный|Istočni|East
Юго-восточный|Jugoistočni|Southeast
Юго-западный|Jugozapadni|Southwest
Западный|Zapadni|West
Северо-западный|Sjeverozapadni|Northwest
Растёт|Raste|Rising
Без изменений|Bez promjene|Steady
Плохая|Loša|Poor
Средняя|Srednja|Moderate
Высокий|Visok|High
Очень высокий|Vrlo visok|Very high
Плохой|Loš|Poor
Очень плохой|Vrlo loš|Very poor
Пример|Primjer|Example
Уже открыто|Već otvoreno|Already open
Не удалось запустить|Nije uspjelo pokretanje|Couldn't start
Не найдено на этом компьютере|Nije pronađeno na ovom računaru|Not found on this computer
Не удалось получить список программ|Lista programa nije učitana|Couldn't get the list of programs
Не удалось сохранить данные. Попробую ещё раз|Podaci nisu sačuvani. Pokušaću ponovo|Couldn't save data. Will try again
Копия сохранена|Kopija je sačuvana|Backup saved
Последняя|Posljednja|Latest
Обновлено|Ažurirano|Updated
Не удалось восстановить данные|Podaci nisu vraćeni|Couldn't restore the data
Не удалось сохранить копию: нет доступа к папке или места на диске|Kopija nije sačuvana: nema pristupa folderu ili prostora na disku|Couldn't save the backup: no access to the folder or no disk space
Это не копия Yupi или файл повреждён|Ovo nije Yupi kopija ili je fajl oštećen|This isn't a Yupi backup or the file is damaged
Копия повреждена|Kopija je oštećena|The backup is damaged
Файл слишком большой для копии Yupi|Fajl je prevelik za Yupi kopiju|The file is too large for a Yupi backup
Город не найден|Grad nije pronađen|City not found
Ищу ленту новостей…|Tražim izvor vijesti…|Looking for a news feed…
Сайт не открылся. Проверь адрес|Sajt se nije otvorio. Provjeri adresu|The site didn't open. Check the address
На этом сайте нет ленты новостей, которую можно читать|Ovaj sajt nema izvor vijesti koji se može čitati|This site has no readable news feed
Такой источник уже есть|Taj izvor već postoji|This source already exists
Обновления появятся вместе с установщиком|Ažuriranja stižu zajedno sa instalacijom|Updates will come with the installer
Источник добавлен|Izvor je dodat|Source added
Yupi сам найдёт ленту и значок сайта.|Yupi će sam naći izvor i ikonicu sajta.|Yupi finds the feed and the site icon by itself.
В каком ты городе?|U kom si gradu?|What city are you in?
Для прогноза погоды. Потом можно поменять.|Za vremensku prognozu. Kasnije možeš promijeniti.|For the weather forecast. You can change it later.
Погода: Open-Meteo. Курсы: Frankfurter, Kraken.|Vrijeme: Open-Meteo. Kursevi: Frankfurter, Kraken.|Weather: Open-Meteo. Rates: Frankfurter, Kraken.
История, скриншот и распознавание пока для примера. Шаблоны уже работают.|Istorija, snimak ekrana i prepoznavanje su za sada primjer. Šabloni već rade.|History, screenshots and text recognition are examples for now. Templates already work.
Следующий раз|Sljedeći put|Next time
Снять экран|Snimi ekran|Capture screen
Не удалось снять экран|Snimak ekrana nije uspio|Couldn't capture the screen
Не удалось сохранить файл|Fajl nije sačuvan|Couldn't save the file
Картинка не прочиталась|Slika nije pročitana|Couldn't read the picture
Буфер занят другой программой|Klipbord koristi drugi program|The clipboard is busy in another program
Текст не распознан|Tekst nije prepoznat|No text recognized
Распознаю текст…|Prepoznajem tekst…|Recognizing text…
Текст скопирован|Tekst je kopiran|Text copied
Картинка скопирована|Slika je kopirana|Picture copied
Сначала сними экран|Prvo snimi ekran|Capture the screen first
Нажми «Снять экран»: окно Yupi на секунду свернётся, потом обведи нужную часть|Klikni „Snimi ekran“: Yupi će se na sekund spustiti, zatim označi potreban dio|Click "Capture screen": Yupi hides for a second, then select the part you need
Время пришло|Vrijeme je|It's time
Пропущено напоминаний|Propušteni podsjetnici|Missed reminders
Не удалось изменить громкость|Jačina nije promijenjena|Couldn't change the volume
Распознанный текст|Prepoznati tekst|Recognized text
Добавь сервер или сайт, Yupi будет проверять его раз в минуту|Dodaj server ili sajt, Yupi će ga provjeravati svake minute|Add a server or site and Yupi will check it every minute
Добавь сервер или сайт в разделе «Админ»|Dodaj server ili sajt u odjeljku „Admin“|Add a server or site in Admin
Добавь сайт в «Мониторинг», и сроки появятся здесь сами|Dodaj sajt u „Nadzor“ i rokovi će se sami pojaviti ovdje|Add a site under Monitoring and its dates will appear here
Есть истёкшие сроки|Ima isteklih rokova|Some dates have expired
Нет данных|Nema podataka|No data
Истёк|Istekao|Expired
срок истёк|rok je istekao|expired
Подключений пока нет|Još nema konekcija|No connections yet
Проверяю…|Provjeravam…|Checking…
Проверь адрес|Provjeri adresu|Check the address
Проверь имя пользователя|Provjeri korisničko ime|Check the user name
В Windows не установлен клиент OpenSSH|OpenSSH klijent nije instaliran u Windowsu|The OpenSSH client isn't installed in Windows
Не удалось открыть подключение|Konekcija nije otvorena|Couldn't open the connection
Не удалось получить ответ|Odgovor nije dobijen|Couldn't get an answer
Такой адрес не найден|Adresa nije pronađena|Address not found
Записей не нашлось|Nema zapisa|No records found
О домене нет открытых сведений|Nema javnih podataka o domenu|No public data about this domain
Узел не отвечает на ping|Uređaj ne odgovara na ping|The host doesn't answer ping
Нет ответа|Nema odgovora|No reply
Потеряно|Izgubljeno|Lost
Дальше ответов нет|Dalje nema odgovora|No further replies
Создан|Registrovan|Created
Серверы|Serveri|Servers
нет интернета|nema interneta|no internet
Без порта Yupi проверяет ping, с портом, например 10.0.0.11:3389, проверяет порт.|Bez porta Yupi provjerava ping, a sa portom, npr. 10.0.0.11:3389, provjerava port.|Without a port Yupi checks ping; with a port, e.g. 10.0.0.11:3389, it checks the port.
не отвечает|ne odgovara|is not responding
Весь день|Cijeli dan|All day
Вход устарел, войди снова|Prijava je istekla, prijavi se ponovo|Sign-in expired, please sign in again
Нет связи с Google|Nema veze sa Googleom|Can't reach Google
Нет файла ключа Google в папке Yupi|Nema Google ključa u Yupi folderu|The Google key file is missing from the Yupi folder
Вход отменён|Prijava je otkazana|Sign-in cancelled
Google не принял вход. Попробуй ещё раз|Google nije prihvatio prijavu. Pokušaj ponovo|Google didn't accept the sign-in. Try again
Google не принял ключ приложения|Google nije prihvatio ključ aplikacije|Google didn't accept the app key
Войди снова и отметь все галочки доступа|Prijavi se ponovo i označi sve dozvole|Sign in again and tick every permission
Включи Google Calendar API и Google Drive API в консоли Google|Uključi Google Calendar API i Google Drive API u Google konzoli|Enable Google Calendar API and Google Drive API in the Google console
Google не разрешил это изменение|Google nije dozvolio ovu izmjenu|Google didn't allow this change
Синхронизация…|Sinhronizacija…|Syncing…
Ещё не было|Još nije bilo|Not yet
Подключён|Povezan|Connected
Продолжи вход в браузере|Nastavi prijavu u pregledaču|Continue signing in in the browser
Открываю вход Google в браузере|Otvaram Google prijavu u pregledaču|Opening Google sign-in in the browser
Готово!|Gotovo!|Done!
Вход выполнен. Закрой это окно и вернись в Yupi.|Prijava uspjela. Zatvori ovaj prozor i vrati se u Yupi.|You're signed in. Close this window and go back to Yupi.
Вход выполнен|Prijava uspjela|Signed in
Календарь обновлён|Kalendar je osvježen|Calendar refreshed
Данные синхронизированы|Podaci su sinhronizovani|Data synced
История буфера удалится совсем.|Istorija klipborda se briše zauvijek.|Clipboard history is deleted for good.
История буфера удалится совсем. Раздел «Админ» тоже: он не синхронизируется.|Istorija klipborda se briše zauvijek. Odjeljak „Admin“ takođe: on se ne sinhronizuje.|Clipboard history is deleted for good. So is Admin: it isn't synced.
Личный|Lični|Personal
Рабочий|Poslovni|Work
Добавить аккаунт Google|Dodaj Google nalog|Add a Google account
Главный: календарь и синхронизация|Glavni: kalendar i sinhronizacija|Main: calendar and sync
Только календарь|Samo kalendar|Calendar only
Войти снова|Prijavi se ponovo|Sign in again
Отключить аккаунт|Isključi nalog|Remove account
Отключить аккаунт?|Isključiti nalog?|Remove this account?
Отключить|Isključi|Remove
Аккаунтов пока нет|Još nema naloga|No accounts yet
Его события исчезнут из Yupi, а в Google Календаре останутся.|Njegovi događaji nestaju iz Yupi-ja, a u Google kalendaru ostaju.|Its events disappear from Yupi but stay in Google Calendar.
Не удалось отключить аккаунт|Nalog nije isključen|Couldn't remove the account
Аккаунт отключён|Nalog je isključen|Account removed
Аккаунт добавлен|Nalog je dodat|Account added
Этот аккаунт уже добавлен|Ovaj nalog je već dodat|This account is already added
Этот аккаунт отключён|Ovaj nalog je isključen|This account is not connected
Запускать вместе с Windows|Pokreni zajedno sa Windowsom|Start with Windows
Загружаю обновление…|Preuzimam ažuriranje…|Downloading the update…
Не удалось загрузить обновление|Ažuriranje nije preuzeto|Couldn't download the update
Нет связи с GitHub|Nema veze sa GitHubom|Can't reach GitHub
У тебя последняя версия|Imaš najnoviju verziju|You have the latest version
Устанавливаю обновление. Yupi откроется сам|Instaliram ažuriranje. Yupi će se sam otvoriti|Installing the update. Yupi will reopen by itself
Yupi работает в трее|Yupi radi u sistemskoj traci|Yupi is running in the tray
Напоминания продолжают приходить. Закрыть совсем: правая кнопка на значке, «Выйти».|Podsjetnici i dalje stižu. Za potpuno zatvaranje: desni klik na ikonu, „Izađi“.|Reminders keep coming. To close it fully: right-click the icon, Exit.
Обновление не удалось. Вернулась прежняя версия|Ažuriranje nije uspjelo. Vraćena je prethodna verzija|The update failed. The previous version is back
Обновление работает только в установленной программе|Ažuriranje radi samo u instaliranom programu|Updating works only in the installed app
Мало места на диске для обновления|Nema dovoljno mjesta na disku za ažuriranje|Not enough disk space for the update
Файл обновления повреждён. Попробуй ещё раз|Datoteka ažuriranja je oštećena. Pokušaj ponovo|The update file is damaged. Try again
Разработка|Razvoj|Development
Соцсети|Društvene mreže|Social media
Своя иконка: ссылка на картинку|Svoja ikonica: link do slike|Your own icon: link to an image
Ссылка на свою иконку|Link do svoje ikonice|Link to your own icon
Картинка не загрузилась. Проверь ссылку|Slika nije učitana. Provjeri link|The image didn't load. Check the link
По этой ссылке нет картинки|Na ovom linku nema slike|There is no image at this link
мин|min|min
Напомнить через столько минут|Podsjeti za ovoliko minuta|Remind in this many minutes
Напомнить через, минут|Podsjeti za, minuta|Remind in, minutes
Крипто|Kripto|Crypto
Курс криптовалют не загрузился|Kurs kriptovaluta nije učitan|Crypto prices did not load
Загружаю…|Učitavam…|Loading…
Просмотр|Pregled|View
Правка|Uredi|Edit
Пустая заметка. Нажми «Правка», чтобы написать.|Prazna bilješka. Klikni „Uredi“ da pišeš.|Empty note. Press Edit to write.
Жирный, Ctrl+B|Podebljano, Ctrl+B|Bold, Ctrl+B
Курсив, Ctrl+I|Kurziv, Ctrl+I|Italic, Ctrl+I
Зачёркнутый|Precrtano|Strikethrough
Список|Lista|List
Нумерованный список|Numerisana lista|Numbered list
Пункт с галочкой|Stavka sa kvačicom|Checklist item
Цитата|Citat|Quote
Код|Kod|Code
Добавить с компьютера|Dodaj sa računara|Add from computer
Нет в списке? Выбрать файл|Nema na listi? Izaberi fajl|Not listed? Choose a file
Добавленные|Dodato|Added
Добавленные программы|Dodati programi|Added programs
Если убрать программу из списка, сама она останется на компьютере.|Ako program ukloniš sa liste, ostaje na računaru.|Removing a program from the list keeps it on the computer.
Не удалось добавить программу|Dodavanje programa nije uspjelo|Couldn't add the program
Не удалось сохранить|Čuvanje nije uspjelo|Couldn't save
Убрать из списка|Ukloni sa liste|Remove from the list
Радиостанции|Radio stanice|Radio stations
Кнопки|Dugmad|Buttons
Прямой эфир|Uživo|Live
Подключение…|Povezivanje…|Connecting…
Радио остановлено|Radio je zaustavljen|Radio stopped
Предыдущая станция|Prethodna stanica|Previous station
Следующая станция|Sljedeća stanica|Next station
Ссылка на станцию|Link stanice|Station link
Название станции|Naziv stanice|Station name
Удалить станцию|Ukloni stanicu|Remove station
Добавить станцию|Dodaj stanicu|Add station
Добавь первую станцию|Dodaj prvu stanicu|Add your first station
Можно не писать: Yupi узнает сам|Nije obavezno: Yupi će ga pronaći|Optional: Yupi will find it
Нужна прямая ссылка на поток. Подойдут MP3, AAC, OGG и файлы M3U или PLS.|Potreban je direktan link strima: MP3, AAC, OGG ili M3U i PLS fajl.|Use a direct stream link: MP3, AAC, OGG, or an M3U or PLS file.
Проверяю станцию…|Provjeravam stanicu…|Checking the station…
Станция добавлена|Stanica je dodata|Station added
Такая станция уже есть|Ta stanica već postoji|That station is already added
Станция не отвечает. Проверь ссылку|Stanica ne odgovara. Provjeri link|The station isn't responding. Check the link
Такой поток Yupi не играет. Нужна ссылка на MP3 или AAC|Yupi ne podržava ovaj strim. Potreban je MP3 ili AAC link|Yupi can't play this stream. Use an MP3 or AAC link
Нужна ссылка, которая начинается с http:// или https://|Link mora početi sa http:// ili https://|The link must start with http:// or https://
Это страница сайта, а не поток. Нужна прямая ссылка, например на .mp3|Ovo je stranica, a ne strim. Potreban je direktan link, npr. .mp3|That's a web page, not a stream. Use a direct link, such as an .mp3
В этом файле нет ссылки на станцию|U ovom fajlu nema linka stanice|This file has no station link
+ Станция|+ Stanica|+ Station
`.trim().split('\n').map(l=>l.split('|'));
/* Тексты с числами: [образец, сербский, английский] */
const RULES=[
[/^(\d+) мин$/,'$1 min','$1 min'],
[/^Напомню в (\d+:\d+)$/,'Podsjetiću u $1','Reminder set for $1'],
[/^Версия ([\d.]+)$/,'Verzija $1','Version $1'],
[/^Доступна версия ([\d.]+)$/,'Dostupna je verzija $1','Version $1 is available'],
[/^Загружаю обновление: (\d+) %$/,'Preuzimam ažuriranje: $1 %','Downloading the update: $1%'],
[/^За (\d+) мин$/,'$1 min prije','$1 min before'],
[/^осталось дней: (-?\d+)$/,'preostalo dana: $1','$1 days left'],
[/^Домен: (.+)$/,'Domen: $1','Domain: $1'],
[/^Диск (\w:)$/,'Disk $1','Drive $1'],
[/^Через (\d+) мин, (.+)$/,'Za $1 min, $2','In $1 min, $2'],
[/^Нет связи, данные на (.+)$/,'Nema veze, podaci od $1','Offline, data from $1'],
[/^(.+)\n(.+)$/s,'$1\n$2','$1\n$2'],
[/^(.+), событий: (\d+)$/,'$1, događaja: $2','$1, events: $2'],
[/^(\d\d:\d\d) (.+)$/,'$1 $2','$1 $2'],
[/^SSL: осталось дней: (\d+)$/,'SSL: preostalo dana: $1','SSL: $1 days left'],
[/^(.+), осталось дней: (\d+)$/,'$1, preostalo dana: $2','$1, $2 days left'],
[/^Осталось: (\d+)$/,'Preostalo: $1','Left: $1'],
[/^Откроет: (\d+)$/,'Otvara: $1','Opens $1'],
[/^Ощущается как (.+)$/,'Subjektivno $1','Feels like $1'],
[/^Станция не отвечает: (.+)$/,'Stanica ne odgovara: $1','The station is not responding: $1'],[/^Добавлено на главную: (.+)$/,'Dodato na početnu: $1','Added to home: $1'],[/^Добавлено на главную программ: (.+)$/,'Dodato programa na početnu: $1','Programs added to home: $1'],
[/^(.+) за неделю$/,'$1 za nedjelju','$1 this week'],
[/^(.+), (\d+) мин назад$/,'$1, prije $2 min','$1, $2 min ago'],
[/^(.+), (\d+) ч назад$/,'$1, prije $2 h','$1, $2 h ago'],
[/^Работает (\d+) из (\d+)$/,'Radi $1 od $2','$1 of $2 up'],
[/^(\d+) мс$/,'$1 ms','$1 ms'],[/^(\d+) мин$/,'$1 min','$1 min'],
[/^(\S+) из (\S+) ГБ$/,'$1 od $2 GB','$1 of $2 GB'],
[/^(\d+) из (\d+)$/,'$1 od $2','$1 of $2'],[/^страница (\d+) из (\d+)$/i,'strana $1 od $2','page $1 of $2'],[/^файлов: (\d+)$/i,'fajlova: $1','files: $1'],
[/^Страница (\d+)$/,'Strana $1','Page $1'],[/^страниц: (\d+)$/,'strana: $1','pages: $1'],
[/^(\S+) КБ$/,'$1 KB','$1 KB'],[/^(\S+) МБ$/,'$1 MB','$1 MB'],
[/^(\S+) КБ, (.+)$/,'$1 KB, $2','$1 KB, $2'],[/^(\S+) МБ, (.+)$/,'$1 MB, $2','$1 MB, $2'],
[/^Ближайший срок: (\d+) дней$/,'Najbliži rok: $1 dana','Next to expire: $1 days'],
[/^(\d+) дн\.$/,'$1 d.','$1 days'],[/^(.+), до (\d.+)$/,'$1, do $2','$1, until $2'],
[/^Шаг (\d+) из (\d+)$/,'Korak $1 od $2','Step $1 of $2'],
[/^Копий: (\d+), по (.+)$/,'Kopija: $1, po $2','Copies: $1, $2 each'],
[/^Групп одинаковых файлов: (\d+)\. Лишнее место: (.+)$/,'Grupa istih fajlova: $1. Višak: $2','Groups of identical files: $1. Wasted space: $2'],
[/^(.+) · (\w)$/,'$1 · $2','$1 · $2'],
[/^Логотип (\d+)$/,'Logo $1','Logo $1'],[/^(Изменить|Удалить) (.+)$/,'$1 $2','$1 $2'],
[/^Обведи область мышкой\. Размер картинки: (.+)$/,'Označi dio mišem. Veličina slike: $1','Select an area. Image size: $1'],
[/^в файле страниц: (\d+), а указано (.+)$/i,'fajl ima strana: $1, a upisano je $2','the file has $1 pages, but you wrote $2'],
[/^файл (.+) уже есть$/i,'fajl $1 već postoji','the file $1 already exists'],
[/^такое имя не подходит: (.+)$/i,'ovo ime ne odgovara: $1','this name can\'t be used: $1'],
[/^не получилось \((.+)\)$/i,'nije uspjelo ($1)','failed ($1)'],
];
