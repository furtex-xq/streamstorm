; StreamStorm Launcher — установщик для Windows (NSIS, собирается на Linux без Wine: makensis installer.nsi)
Unicode true
ManifestDPIAware true
SetCompressor /SOLID lzma
SetCompressorDictSize 64
!include "MUI2.nsh"
!include "FileFunc.nsh"

!define APPNAME "StreamStorm Launcher"
!define EXE "StreamStorm Launcher.exe"
!ifndef VERSION
!define VERSION "1.0.0"
!endif
!define REGKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\StreamStormLauncher"

Name "${APPNAME}"
OutFile "dist\StreamStorm-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\StreamStorm Launcher"
InstallDirRegKey HKCU "Software\StreamStorm\Launcher" "InstallDir"
RequestExecutionLevel user
BrandingText "StreamStorm · streamstorm.fun"
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1049 "ProductName" "${APPNAME}"
VIAddVersionKey /LANG=1049 "CompanyName" "StreamStorm"
VIAddVersionKey /LANG=1049 "FileDescription" "Установщик StreamStorm Launcher"
VIAddVersionKey /LANG=1049 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1049 "LegalCopyright" "© StreamStorm"

!define MUI_ICON "build\icon.ico"
!define MUI_UNICON "build\icon.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "StreamStorm Launcher для Windows"
!define MUI_WELCOMEPAGE_TEXT "Интерактивные игры для TikTok LIVE в отдельном окне.$\r$\n$\r$\nИгры и новые режимы обновляются сами, ключ и настройки хранятся на этом компьютере.$\r$\n$\r$\nНажмите «Далее», чтобы продолжить."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Запустить StreamStorm"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Russian"

Section "Install"
  ; закрыть запущенный лаунчер перед обновлением
  nsExec::Exec 'taskkill /IM "${EXE}" /F'
  Sleep 400
  SetOutPath "$INSTDIR"
  ; dxcompiler.dll нужен только для WebGPU, играм он не нужен (минус ~25 МБ)
  File /r /x "dxcompiler.dll" "dist\win-unpacked\*.*"
  WriteUninstaller "$INSTDIR\Uninstall StreamStorm.exe"
  CreateShortCut "$DESKTOP\StreamStorm.lnk" "$INSTDIR\${EXE}"
  CreateShortCut "$SMPROGRAMS\StreamStorm.lnk" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "Software\StreamStorm\Launcher" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${REGKEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "${REGKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${REGKEY}" "Publisher" "StreamStorm"
  WriteRegStr HKCU "${REGKEY}" "URLInfoAbout" "https://streamstorm.fun/"
  WriteRegStr HKCU "${REGKEY}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${REGKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${REGKEY}" "UninstallString" '"$INSTDIR\Uninstall StreamStorm.exe"'
  WriteRegDWORD HKCU "${REGKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${REGKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  IntFmt $0 "0x%08X" $0
  WriteRegDWORD HKCU "${REGKEY}" "EstimatedSize" "$0"
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /IM "${EXE}" /F'
  Sleep 400
  Delete "$DESKTOP\StreamStorm.lnk"
  Delete "$SMPROGRAMS\StreamStorm.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${REGKEY}"
  DeleteRegKey HKCU "Software\StreamStorm\Launcher"
SectionEnd
