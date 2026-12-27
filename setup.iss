; Установщик без прав администратора: ISCC setup.iss
#ifndef Source
  #define Source "dist\program"
#endif
#define Version Trim(FileRead(FileOpen(Source + "\_internal\version.txt")))
#ifdef Test
  #define Name "Yupi Test"
  #define Id "YupiTest"
  #define Mutex "Yupi-47822"
#else
  #define Name "Yupi"
  #define Id "Yupi"
  #define Mutex "Yupi-47821"
#endif

[Setup]
AppId={#Id}
AppName={#Name}
AppVersion={#Version}
AppVerName={#Name} {#Version}
AppPublisher=Yuriy-Sam
AppPublisherURL=https://github.com/Yuriy-Sam/yupi
DefaultDirName={localappdata}\Programs\{#Name}
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.22000
DisableProgramGroupPage=yes
DisableDirPage=yes
DisableReadyPage=yes
AppMutex={#Mutex}
CloseApplications=no
OutputDir=dist
OutputBaseFilename=Yupi-Setup-{#Version}
SetupIconFile=ui\yupi.ico
UninstallDisplayIcon={app}\program\Yupi.exe
WizardStyle=modern
#ifdef Test
Compression=none
#else
Compression=lzma2/normal
SolidCompression=yes
#endif

[Languages]
Name: "ru"; MessagesFile: "compiler:Languages\Russian.isl"
Name: "en"; MessagesFile: "compiler:Default.isl"

[CustomMessages]
ru.Auto=Запускать вместе с Windows
en.Auto=Start with Windows

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"
Name: "auto"; Description: "{cm:Auto}"

[InstallDelete]
; от прежней версии не должно остаться лишних файлов
Type: filesandordirs; Name: "{app}\program"

[Files]
Source: "{#Source}\*"; DestDir: "{app}\program"; Flags: recursesubdirs ignoreversion

[Icons]
Name: "{autoprograms}\{#Name}"; Filename: "{app}\program\Yupi.exe"
Name: "{autodesktop}\{#Name}"; Filename: "{app}\program\Yupi.exe"; Tasks: desktopicon

[Registry]
; при обновлении автозапуск не трогаем: его могли выключить в настройках
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "{#Name}"; ValueData: """{app}\program\Yupi.exe"" --tray"; Tasks: auto; Check: not WizardSilent
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: none; ValueName: "{#Name}"; Flags: uninsdeletevalue dontcreatekey

[Run]
Filename: "{app}\program\Yupi.exe"; Description: "{cm:LaunchProgram,{#Name}}"; Flags: nowait postinstall skipifsilent
