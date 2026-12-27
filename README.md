# Yupi

Личная программа для Windows 11: программы и сайты, календарь, дела, заметки, напоминания, погода, курсы, новости, инструменты для файлов.

A personal dashboard for Windows 11. Interface: Russian, Serbian, English.

- [О программе / About](https://yuriy-sam.github.io/yupi/)
- [Политика конфиденциальности / Privacy policy](https://yuriy-sam.github.io/yupi/privacy.html)

## Установка

Скачай `Yupi-Setup-….exe` со страницы [Releases](https://github.com/Yuriy-Sam/yupi/releases/latest) и запусти. Права администратора не нужны. Обновления Yupi находит сам.

## Новый выпуск

Поменяй номер в `version.txt`, напиши изменения в `notes.md`, сохрани коммит и отправь тег с тем же номером, например `v1.0.1`. GitHub сам соберёт установщик и выложит его.

## Запуск из кода

Нужен Python 3.13.

```
py -3.13 -m venv .venv
.venv\Scripts\pip install -r requirements.txt
Yupi.bat
```

Для входа через Google нужен свой ключ OAuth типа Desktop app: положи скачанный файл `client_secret_….json` в `%LOCALAPPDATA%\Yupi`. В репозитории ключа нет.

Лицензия: AGPL-3.0.
