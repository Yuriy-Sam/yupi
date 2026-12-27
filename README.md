# Yupi

Личная программа для Windows 11: программы и сайты, календарь, дела, заметки, напоминания, погода, курсы, новости, инструменты для файлов.

A personal dashboard for Windows 11. Interface: Russian, Serbian, English.

- [О программе / About](https://yuriy-sam.github.io/yupi/)
- [Политика конфиденциальности / Privacy policy](https://yuriy-sam.github.io/yupi/privacy.html)

## Запуск из кода

Нужен Python 3.13.

```
py -3.13 -m venv .venv
.venv\Scripts\pip install -r requirements.txt
Yupi.bat
```

Для входа через Google нужен свой ключ OAuth типа Desktop app: положи скачанный файл `client_secret_….json` в `%LOCALAPPDATA%\Yupi`. В репозитории ключа нет.

Лицензия: AGPL-3.0.
