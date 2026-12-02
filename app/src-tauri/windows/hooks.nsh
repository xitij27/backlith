; SPDX-License-Identifier: GPL-3.0-or-later
; Backlith's hooks into Tauri's NSIS installer (tauri.conf.json, bundle > windows > nsis).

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
!macroend

!macro NSIS_HOOK_POSTUNINSTALL
  ; The uninstaller's "delete app data" box covers Tauri's own folder;
  ; Backlith's settings, cache and pictures live in %APPDATA%\Backlith.
  ${If} $DeleteAppDataCheckboxState = 1
    RMDir /r "$APPDATA\Backlith"
  ${EndIf}
!macroend
