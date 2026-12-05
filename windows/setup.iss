; مثبّت «ماكرو المعاتيق» لويندوز — يبنيه GitHub Actions
#define AppVer GetEnv("APP_VERSION")
#if AppVer == ""
  #define AppVer "1.0.0"
#endif

[Setup]
AppId={{6F1B0C7E-3D52-4C55-9A7B-5A1E0C2D8E41}
AppName=ماكرو المعاتيق
AppVersion={#AppVer}
AppPublisher=محمد علي المعاتيق
AppPublisherURL=https://github.com/taroot80-blip/macro-almaateeq
DefaultDirName={localappdata}\Programs\MacroAlmaateeq
DefaultGroupName=ماكرو المعاتيق
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputDir=..\out
OutputBaseFilename=MacroAlmaateeq-Setup
SetupIconFile=app.ico
UninstallDisplayIcon={app}\MacroAlmaateeq.exe
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=force

[Languages]
#if FileExists(AddBackslash(CompilerPath) + "Languages\Arabic.isl")
Name: "ar"; MessagesFile: "compiler:Languages\Arabic.isl"
#endif
Name: "en"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "autostart"; Description: "شغّل ماكرو المعاتيق مع بدء ويندوز (لتعمل الماكروهات دون فتحه)"; Flags: checkedonce
Name: "desktopicon"; Description: "أيقونة على سطح المكتب"; Flags: checkedonce

[Files]
Source: "bin\Release\net48\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\ماكرو المعاتيق"; Filename: "{app}\MacroAlmaateeq.exe"
Name: "{autodesktop}\ماكرو المعاتيق"; Filename: "{app}\MacroAlmaateeq.exe"; Tasks: desktopicon

[Registry]
Root: HKCU; Subkey: "Software\Microsoft\Windows\CurrentVersion\Run"; ValueType: string; ValueName: "MacroAlmaateeq"; ValueData: """{app}\MacroAlmaateeq.exe"" --tray"; Tasks: autostart; Flags: uninsdeletevalue

[Run]
Filename: "{app}\MacroAlmaateeq.exe"; Description: "افتح ماكرو المعاتيق الآن"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "taskkill.exe"; Parameters: "/F /IM MacroAlmaateeq.exe"; Flags: runhidden; RunOnceId: "KillApp"
