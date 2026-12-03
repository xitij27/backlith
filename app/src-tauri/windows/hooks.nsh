; SPDX-License-Identifier: GPL-3.0-or-later
; Backlith's hooks into Tauri's NSIS installer (tauri.conf.json, bundle > windows > nsis).

; Backlith tidies the desktop, so it doesn't add to it (author, 1.0): the
; finish page's "Create desktop shortcut" box starts unticked. Tauri's
; template includes this file before it defines that page.
!define MUI_FINISHPAGE_SHOWREADME_NOTCHECKED

!macro NSIS_HOOK_POSTINSTALL
  ; Silent and passive installs skip the finish page, and Tauri's template
  ; then creates the desktop shortcut anyway; take it away again.
  ${If} $PassiveMode = 1
  ${OrIf} ${Silent}
    Delete "$DESKTOP\${PRODUCTNAME}.lnk"
  ${EndIf}
!macroend

!macro NSIS_HOOK_PREUNINSTALL
  ; This runs before the template's own "is it running?" check, so stop
  ; Backlith here: otherwise it could put icons back into zones after the undo.
  nsExec::Exec 'taskkill /IM "${MAINBINARYNAME}.exe" /F'
  Pop $0
  ; Don't leave a startup entry pointing at a deleted program.
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "Backlith"
  ; A silent uninstall (such as one run by an update) doesn't ask or undo.
  IfSilent backlith_no_undo
  MessageBox MB_YESNO|MB_ICONQUESTION "Put your desktop icons and wallpaper back the way they were before Backlith?" IDNO backlith_no_undo
  ExecWait '"$INSTDIR\${MAINBINARYNAME}.exe" --undo'
  backlith_no_undo:
  ; "Delete app data" also covers the calendar links in Credential Manager.
  ; The box is answered before this hook runs, and the program still exists here.
  ${If} $DeleteAppDataCheckboxState = 1
    ExecWait '"$INSTDIR\${MAINBINARYNAME}.exe" --forget-links'
  ${EndIf}
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  ; The uninstaller's "delete app data" box covers Tauri's own folder;
  ; Backlith's settings, cache and pictures live in %APPDATA%\Backlith.
  ${If} $DeleteAppDataCheckboxState = 1
    RMDir /r "$APPDATA\Backlith"
  ${EndIf}
!macroend
