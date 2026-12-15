"use client";

import { useEffect, useRef, useState } from "react";

const licenseKey = process.env.NEXT_PUBLIC_APRYSE_TRIAL_KEY?.trim();
type Viewer = Awaited<ReturnType<(typeof import("@pdftron/webviewer"))["default"]>>;

function disposeViewer(viewer: Viewer) {
  try {
    const ui = viewer.UI as unknown as { dispose?: () => unknown };
    if (typeof ui.dispose === "function") {
      void Promise.resolve(ui.dispose()).catch(() => {});
    } else {
      void Promise.resolve(viewer.Core.documentViewer.closeDocument()).catch(() => {});
    }
  } catch { /* The detached viewer can no longer be used. */ }
}

export default function PdfEditorTrial() {
  const host = useRef<HTMLDivElement>(null);
  const instance = useRef<Viewer | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const selected = useRef(false);
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [editing, setEditing] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [fileName, setFileName] = useState("");
  const [pageCount, setPageCount] = useState(0);
  const [snapshot, setSnapshot] = useState<Blob | null>(null);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("Starting PDF Editor…");
  const [retry, setRetry] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    const local = process.env.NODE_ENV === "development" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
    setAllowed(local);
    if (!local) {
      setMessage("PDF text editing is not available in production yet.");
      return;
    }
    if (!licenseKey) {
      setMessage("Trial key is missing. Set NEXT_PUBLIC_APRYSE_TRIAL_KEY in .env.local and restart Next.js.");
      return;
    }
    const root = host.current;
    if (!root) return;
    const mount = document.createElement("div");
    mount.style.width = "100%";
    mount.style.height = "100%";
    root.appendChild(mount);
    let cancelled = false;
    let viewer: Viewer | null = null;
    setReady(false);
    selected.current = false;
    setLoaded(false);
    setCanUndo(false);
    setCanRedo(false);
    setEditing(false);
    setSnapshot(null);
    setMessage("Loading PDF Editor… (first load may take longer)");
    async function start() {
      try {
        const { default: WebViewer } = await import("@pdftron/webviewer");
        if (cancelled) return;
        viewer = await WebViewer({
          path: "/webviewer",
          licenseKey,
          fullAPI: true,
        }, mount);
        if (cancelled) {
          disposeViewer(viewer);
          mount.remove();
          return;
        }
        viewer.UI.enableFeatures([
          viewer.UI.Feature.ContentEdit,
          viewer.UI.Feature.FilePicker,
        ]);
        instance.current = viewer;
        const dv = viewer.Core.documentViewer;
        const manager = dv.getContentEditManager();
        const refreshHistory = () => {
          if (cancelled || !viewer) return;
          syncHistory(viewer);
          setEditing(manager.isInContentEditMode());
        };
        manager.addEventListener("undoRedoStatusChanged", refreshHistory);
        manager.addEventListener("contentEditModeStarted", refreshHistory);
        manager.addEventListener("contentEditModeEnded", refreshHistory);
        manager.addEventListener("contentBoxEditEnded", refreshHistory);
        viewer.Core.documentViewer.addEventListener("documentLoaded", () => {
          if (!cancelled) {
            selected.current = true;
            const doc = viewer?.Core.documentViewer.getDocument();
            setFileName(doc?.getFilename() || "Document.pdf");
            setPageCount(viewer?.Core.documentViewer.getPageCount() || 0);
            setLoaded(true);
            setSnapshot(null);
            setMessage("");
            if (viewer) {
              viewer.UI.setFitMode(viewer.UI.FitMode.FitPage);
              refreshHistory();
            }
          }
        });
        viewer.Core.documentViewer.addEventListener("documentUnloaded", () => {
          if (!cancelled) {
            selected.current = false;
            setLoaded(false);
            setSnapshot(null);
            setFileName("");
            setPageCount(0);
            setCanUndo(false);
            setCanRedo(false);
            setEditing(false);
          }
        });
        setReady(true);
        setMessage("Choose a PDF to start.");
      } catch (err) {
        if (!cancelled) {
          console.error("PDF Editor initialization failed", err);
          setReady(false);
          setMessage("PDF Editor could not start. Check the SDK files, trial license and browser console, then retry.");
          if (viewer) disposeViewer(viewer);
          instance.current = null;
          mount.replaceChildren();
        }
      }
    }
    void start();
    return () => {
      cancelled = true;
      instance.current = null;
      if (viewer) disposeViewer(viewer);
      mount.remove();
    };
  }, [retry]);

  function syncHistory(viewer: Viewer) {
    try {
      const history = viewer.Core.documentViewer.getContentEditHistoryManager();
      setCanUndo(history.canUndo());
      setCanRedo(history.canRedo());
    } catch {
      setCanUndo(false);
      setCanRedo(false);
    }
  }

  async function changeHistory(action: "undo" | "redo") {
    const viewer = instance.current;
    if (!viewer || !loaded || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      const history = viewer.Core.documentViewer.getContentEditHistoryManager();
      if (action === "undo" && history.canUndo()) {
        await Promise.resolve(history.undo());
      } else if (action === "redo" && history.canRedo()) {
        await Promise.resolve(history.redo());
      } else {
        setMessage(action === "undo" ? "Nothing to undo." : "Nothing to redo.");
        return;
      }
      setSnapshot(null);
      setMessage("");
    } catch (error) {
      console.error("Content edit history error", error);
      setMessage("Could not change history. Finish editing the current text box and try again.");
    } finally {
      syncHistory(viewer);
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function openPdf(file?: File) {
    const viewer = instance.current;
    if (!file || !viewer || busyRef.current) return;
    if ((!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") || file.size > 30 * 1024 * 1024) {
      setMessage("Choose a PDF of up to 30 MB.");
      return;
    }
    if (selected.current && !window.confirm("Open another PDF? Download your changes first if needed.")) return;
    try {
      setLoaded(false);
      setCanUndo(false);
      setCanRedo(false);
      setEditing(false);
      setSnapshot(null);
      setMessage("Opening PDF…");
      await viewer.UI.loadDocument(file, { filename: file.name });
    } catch {
      setMessage("Could not open this PDF. Check that the file is valid and not restricted.");
    }
  }

  async function beginTextEdit() {
    const viewer = instance.current;
    if (!viewer || !loaded || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setMessage("Checking the current page…");
    try {
      const dv = viewer.Core.documentViewer;
      const doc = dv.getDocument();
      if (!doc) throw new Error("No PDF loaded.");
      const text = await doc.loadPageText(dv.getCurrentPage());
      if (!text || !text.trim()) {
        setMessage("No selectable text on this page. It may be a scanned image. Direct text editing is unavailable on this page.");
        return;
      }
      const manager = dv.getContentEditManager();
      if (!manager.isInContentEditMode()) await manager.startContentEditMode();
      viewer.UI.setToolMode(viewer.Core.Tools.ToolNames.CONTENT_EDIT);
      setEditing(true);
      syncHistory(viewer);
      setSnapshot(null);
      setMessage("Double-click a text box to place the cursor. Backspace / Delete removes text; type to add text. Save & Preview when finished.");
    } catch (error) {
      console.error("Could not start PDF text edit", error);
      setMessage("Text edit could not start. Try a normal, unprotected PDF exported from Word.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  async function finishContentEdit(viewer: Viewer) {
    const manager = viewer.Core.documentViewer.getContentEditManager();
    if (manager.isInContentEditMode()) {
      await manager.endContentEditMode();
    }
    viewer.UI.setToolbarGroup(viewer.UI.ToolbarGroup.VIEW);
    setEditing(false);
    syncHistory(viewer);
  }

  async function runAction(action: "save" | "download") {
    const viewer = instance.current;
    if (!viewer || !loaded || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setMessage("Preparing edited PDF…");
    try {
      await finishContentEdit(viewer);
      const doc = viewer.Core.documentViewer.getDocument();
      if (!doc) throw new Error("No PDF loaded.");
      const xfdfString = await viewer.Core.annotationManager.exportAnnotations();
      const data = await doc.getFileData({ xfdfString });
      const blob = new Blob([data], { type: "application/pdf" });
      if (!blob.size) throw new Error("Empty PDF.");
      setSnapshot(blob);
      if (action === "download") {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = (doc.getFilename() || fileName || "document").replace(/\.pdf$/i, "") + "-edited.pdf";
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 30000);
        setMessage("Download requested. Check the downloaded PDF.");
      } else {
        setMessage("Preview ready. Changes are saved in this session. Download PDF to keep a copy.");
      }
    } catch (e) {
      console.error("PDF editor action failed", e);
      setMessage("Could not complete this action. Finish the active text box and try again.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function fit(mode: "width" | "page") {
    const viewer = instance.current;
    if (viewer && loaded && !busyRef.current) {
      viewer.UI.setFitMode(mode === "width" ? viewer.UI.FitMode.FitWidth : viewer.UI.FitMode.FitPage);
    }
  }

  useEffect(() => {
    if (!expanded) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setExpanded(false);
    }
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("keydown", escape);
      document.body.style.overflow = original;
    };
  }, [expanded]);

  return (
    <section className={"pds-panel sds-editor-trial" + (expanded ? " sds-editor-expanded" : "")}>
      <style>{`
        .sds-editor-trial{gap:6px;min-width:0;padding:10px!important;background:#f8fafb!important;border-radius:10px!important}
        .sds-editor-header{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0}
        .sds-editor-identity{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0}
        .sds-editor-identity h3{font-size:18px!important}
        .sds-editor-toolbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;padding:6px;background:white;border:1px solid #dce5eb;border-radius:7px}
        .sds-editor-actions,.sds-editor-history,.sds-editor-views{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
        .sds-editor-history{padding:0 6px;border-left:1px solid #dce5eb;border-right:1px solid #dce5eb}
        .sds-editor-views{margin-left:auto}
        .sds-editor-toolbar button,.sds-editor-header button{padding:7px 10px;font-size:13px;white-space:nowrap}
        .sds-editor-toolbar button.sds-history-btn{background:#f3f7f9;color:#18384a;display:inline-flex;gap:5px;align-items:center;font-size:13px}
        .sds-editor-toolbar button.sds-history-btn:disabled{opacity:.4}
        .sds-editor-mode{font-size:12px;font-weight:650;color:#526976;white-space:nowrap}
        .sds-editor-mode.sds-editing{color:#17636b}
        .sds-editor-toolbar .sds-save{background:#e5f2eb;color:#215e40;border-color:#bedacb}
        .sds-editor-toolbar .sds-download{background:#17636b;color:white;border-color:#17636b}
        .sds-editor-file{font-size:12px;color:#536b79;min-width:0;overflow-wrap:anywhere}
        .sds-editor-host-wrap{position:relative;min-width:0;min-height:0}
        .sds-editor-host{height:max(520px,calc(100dvh - 145px));width:100%;min-width:0;overflow:hidden;border:1px solid #dce5eb;border-radius:7px;background:#eef2f5}
        .sds-editor-host iframe{width:100%;height:100%;border:none}
        .sds-editor-expanded{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-width:none!important;max-height:none!important;z-index:2147483000;display:flex!important;flex-direction:column;border-radius:0!important;overflow:hidden}
        .sds-editor-expanded .sds-editor-host-wrap{flex:1;display:flex}
        .sds-editor-expanded .sds-editor-host{height:auto;flex:1;min-height:0}
        .sds-editor-busy{position:absolute;inset:0;background:rgba(245,249,250,.68);display:grid;place-items:center;z-index:2;color:#17636b;font-weight:650}
        .sds-editor-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11px;color:#607784}
        .sds-editor-trial .pds-status{padding:5px 8px;font-size:12px}
        @media(max-width:650px){.sds-editor-identity{gap:4px}.sds-editor-toolbar{gap:5px}.sds-editor-trial{padding:6px!important}.sds-editor-views{margin-left:0}.sds-editor-history{border:0;padding:0}}
      `}</style>
      <div className="sds-editor-header">
        <div className="sds-editor-identity">
          <h3>PDF Editor <small>Trial</small></h3>
          {loaded && <span className="sds-editor-file">{fileName} · {pageCount} page{pageCount === 1 ? "" : "s"}</span>}
        </div>
        {allowed && licenseKey && <button type="button" onClick={() => setExpanded(v => !v)}>{expanded ? "Exit fullscreen" : "Fullscreen"}</button>}
      </div>
      {allowed && licenseKey && <div className="sds-editor-toolbar">
        <input ref={picker} hidden type="file" accept=".pdf,application/pdf" onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          void openPdf(file);
        }}/>
        <div className="sds-editor-actions">
          <button type="button" disabled={!ready || busy} onClick={() => picker.current?.click()}>Choose PDF</button>
          <button type="button" className={editing ? "pds-primary" : ""} disabled={!loaded || busy} onClick={() => void beginTextEdit()}>Edit Text</button>
        </div>
        <div className="sds-editor-history" role="group" aria-label="PDF text edit history">
          <button type="button" className="sds-history-btn" title="Undo last text edit" disabled={!loaded || busy || !canUndo} onClick={() => void changeHistory("undo")}><span aria-hidden="true">↶</span> Undo</button>
          <button type="button" className="sds-history-btn" title="Redo last undone text edit" disabled={!loaded || busy || !canRedo} onClick={() => void changeHistory("redo")}><span aria-hidden="true">↷</span> Redo</button>
        </div>
        <div className="sds-editor-actions">
          <button type="button" className="sds-save" disabled={!loaded || busy} onClick={() => void runAction("save")}>Save &amp; Preview</button>
          <button type="button" className="sds-download" disabled={!loaded || busy} onClick={() => void runAction("download")}>Download PDF</button>
        </div>
        <div className="sds-editor-views">
          {loaded && <span className={"sds-editor-mode" + (editing ? " sds-editing" : "")}>{editing ? "Editing" : "Preview"}</span>}
          <button type="button" disabled={!loaded || busy} onClick={() => fit("width")}>Fit Width</button>
          <button type="button" disabled={!loaded || busy} onClick={() => fit("page")}>Fit Page</button>
        </div>
        {!ready && <button type="button" onClick={() => setRetry(n => n + 1)}>Reload editor</button>}
      </div>}
      {message && <p role="status" className="pds-status">{message}</p>}
      <div className="sds-editor-host-wrap" style={!allowed || !licenseKey ? {display:"none"} : undefined}>
        <div ref={host} className="sds-editor-host"/>
        {busy && <div className="sds-editor-busy" role="status">Preparing…</div>}
      </div>
      <div className="sds-editor-footer">
        <span>Local trial · No wallet charge · Authorized documents only</span>
        {snapshot && <span>Last prepared copy: {(snapshot.size / 1024).toFixed(1)} KB</span>}
      </div>
    </section>
  );
}
