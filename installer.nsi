Unicode true
RequestExecutionLevel user
!include "MUI2.nsh"
!include "x64.nsh"
!define APP "STALZONE Market"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\StalzoneMarket"
!define MUI_ICON "launcher/mark.ico"
!define MUI_UNICON "launcher/mark.ico"
Name "${APP}"
OutFile "dist/StalzoneMarket-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\StalzoneMarket"
SetCompressor /SOLID lzma
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1049 "ProductName" "${APP}"
VIAddVersionKey /LANG=1049 "FileDescription" "Установщик ${APP}"
VIAddVersionKey /LANG=1049 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1049 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=1049 "LegalCopyright" "STALZONE Market"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\StalzoneLauncher.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Russian"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "Нужна 64-разрядная версия Windows." /SD IDOK
    Abort
  ${EndIf}
FunctionEnd

Section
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
  CreateShortcut "$DESKTOP\${APP}.lnk" "$INSTDIR\StalzoneLauncher.exe"
  WriteRegStr HKCU "${KEY}" "DisplayName" "${APP}"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\StalzoneLauncher.exe"
  WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  Delete "$SMPROGRAMS\${APP}.lnk"
  Delete "$DESKTOP\${APP}.lnk"
  Delete "$INSTDIR\StalzoneLauncher.exe"
  Delete "$INSTDIR\README-RU.txt"
  Delete "$INSTDIR\LICENSE"
  Delete "$INSTDIR\THIRD-PARTY-NOTICES.txt"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
