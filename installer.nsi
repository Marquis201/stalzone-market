Unicode true
RequestExecutionLevel user
!include "MUI2.nsh"
!include "x64.nsh"
!include "FileFunc.nsh"
!include "Sections.nsh"
!define APP "STALZONE Market"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\StalzoneMarket"
!define MUI_ICON "launcher/mark.ico"
!define MUI_UNICON "launcher/mark.ico"
Name "${APP}"
OutFile "dist/StalzoneMarket-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\StalzoneMarket"
InstallDirRegKey HKCU "${KEY}" "InstallLocation"
SetCompressor /SOLID lzma
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1049 "ProductName" "${APP}"
VIAddVersionKey /LANG=1049 "FileDescription" "Установщик ${APP}"
VIAddVersionKey /LANG=1049 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1049 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=1049 "LegalCopyright" "STALZONE Market"
!insertmacro MUI_PAGE_WELCOME
!define MUI_COMPONENTSPAGE_NODESC
!insertmacro MUI_PAGE_COMPONENTS
!define MUI_DIRECTORYPAGE_TEXT_TOP "Выберите папку для лаунчера STALZONE Market. Профиль и пакеты обновлений останутся в папке пользователя."
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE CheckDirectory
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\StalzoneLauncher.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Russian"

Function CheckDirectory
  ReadRegStr $0 HKCU "${KEY}" "InstallLocation"
  ${If} $0 != "$INSTDIR"
  ${AndIf} ${FileExists} "$INSTDIR\*.*"
    FindFirst $1 $2 "$INSTDIR\*.*"
    ${DoWhile} $2 != ""
      ${If} $2 != "."
      ${AndIf} $2 != ".."
        FindClose $1
        MessageBox MB_ICONSTOP "Выберите пустую папку или папку установленного STALZONE Market." /SD IDOK
        Abort
      ${EndIf}
      FindNext $1 $2
    ${Loop}
    FindClose $1
  ${EndIf}
FunctionEnd

Section "STALZONE Market и ярлык в меню «Пуск»"
  SectionIn RO
  IfSilent 0 +2
    Call CheckDirectory
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  File /oname=StalzoneLauncher.exe "launcher/target/x86_64-pc-windows-gnu/release/market-launcher.exe"
  File "market/README-RU.txt"
  File "LICENSE"
  File "THIRD-PARTY-NOTICES.txt"
  Delete "$INSTDIR\Licenses\EXBO-Apache-2.0.txt"
  Delete "$INSTDIR\Licenses\Launcher-Notices.txt"
  Delete "$INSTDIR\Licenses\Notices.txt"
  RMDir "$INSTDIR\Licenses"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\${APP}.lnk" "$INSTDIR\StalzoneLauncher.exe"
  ReadRegStr $0 HKCU "${KEY}" "InstallLocation"
  ReadRegDWORD $1 HKCU "${KEY}" "DesktopShortcut"
  ${If} $0 != ""
  ${AndIf} $1 != 0
    Delete "$DESKTOP\${APP}.lnk"
  ${EndIf}
  WriteRegDWORD HKCU "${KEY}" "DesktopShortcut" 0
  WriteRegStr HKCU "${KEY}" "DisplayName" "${APP}"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\StalzoneLauncher.exe"
  WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd

Section "Создать ярлык на рабочем столе" SEC_DESKTOP
  ClearErrors
  CreateShortcut "$DESKTOP\${APP}.lnk" "$INSTDIR\StalzoneLauncher.exe"
  IfErrors +2
    WriteRegDWORD HKCU "${KEY}" "DesktopShortcut" 1
SectionEnd

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "Нужна 64-разрядная версия Windows." /SD IDOK
    Abort
  ${EndIf}
  ClearErrors
  ReadRegDWORD $0 HKCU "${KEY}" "DesktopShortcut"
  ${IfNot} ${Errors}
  ${AndIf} $0 == 0
    !insertmacro UnselectSection ${SEC_DESKTOP}
  ${EndIf}
  ${GetParameters} $0
  ClearErrors
  ${GetOptions} $0 "/NODESKTOP" $1
  ${IfNot} ${Errors}
    !insertmacro UnselectSection ${SEC_DESKTOP}
  ${EndIf}
FunctionEnd

Section "Uninstall"
  SetShellVarContext current
  ReadRegStr $0 HKCU "${KEY}" "InstallLocation"
  ${If} $0 == "$INSTDIR"
    Delete "$SMPROGRAMS\${APP}.lnk"
    ReadRegDWORD $1 HKCU "${KEY}" "DesktopShortcut"
    ${If} $1 == 1
      Delete "$DESKTOP\${APP}.lnk"
    ${EndIf}
    DeleteRegKey HKCU "${KEY}"
  ${EndIf}
  Delete "$INSTDIR\StalzoneLauncher.exe"
  Delete "$INSTDIR\README-RU.txt"
  Delete "$INSTDIR\LICENSE"
  Delete "$INSTDIR\THIRD-PARTY-NOTICES.txt"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
