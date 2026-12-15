import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeftRight, ChevronDown, Globe2, Menu, Moon, MountainSnow, X } from "lucide-react";

type Section = {
  title: string;
  active: boolean;
  items: [string, () => void][];
};

type HeaderProps = {
  zh: boolean;
  home: boolean;
  topic: boolean;
  onTopic: () => void;
  collector: boolean;
  editionLabel: string;
  sections: Section[];
  onHome: () => void;
  onLanguage: () => void;
  onStyle: () => void;
  children?: ReactNode;
};

export default function AtlasHeader({ zh, home, topic, onTopic, collector, editionLabel, sections, onHome, onLanguage, onStyle, children }: HeaderProps) {
  const [menu, setMenu] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  function close() {
    setMenu(null);
    setMobile(false);
  }

  useEffect(() => {
    if (!mobile && !menu) return;
    function dismiss(event: Event) {
      if (!header.current?.contains(event.target as Node)) close();
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      const trigger = mobile ? toggle.current : header.current?.querySelector<HTMLButtonElement>(".atlas-nav button[aria-expanded=true]");
      close();
      trigger?.focus();
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [menu, mobile]);

  const goHome = () => { close(); onHome(); };
  const styleName = collector ? (zh ? "简约" : "Simple") : (zh ? "典藏" : "Collector");
  return <header ref={header} className="atlas-header" lang={zh ? "zh-CN" : "en"} aria-label={zh ? "站点工具栏" : "Site toolbar"}>
    <div className="atlas-mast">
      <button type="button" className="atlas-brand" onClick={goHome} aria-label={zh ? "ChronoAtlas 首页" : "ChronoAtlas home"}>
        <span><MountainSnow aria-hidden="true" strokeWidth={1.55} size={26} /></span>
        {collector ? <b>ChronoAtlas<small>{editionLabel}</small></b> : "ChronoAtlas"}
      </button>
      <nav className="atlas-nav" aria-label={zh ? "主导航" : "Main navigation"} data-expanded={mobile} id="atlas-nav">
        <button type="button" onClick={goHome} aria-current={home ? "page" : undefined}>{zh ? "世界总览" : "World overview"}</button>
        <button type="button" onClick={() => { close(); onTopic(); }} aria-current={topic ? "page" : undefined}>{zh ? "三国专题" : "Three Kingdoms"}</button>
        {sections.map(({ title, active, items }) => <div className="atlas-nav-item" key={title}>
          <button type="button" aria-expanded={menu === title} data-active={active}
            onClick={() => setMenu(menu === title ? null : title)}>{title}<ChevronDown size={13} /></button>
          {menu === title && <div className="atlas-subnav">
            {items.map(([label, action]) => <button type="button" key={label} onClick={() => { close(); action(); }}>{label}</button>)}
          </div>}
        </div>)}
      </nav>
      <div className="atlas-preferences">
        {(home || topic) && <button type="button" className="atlas-quick-switch" onClick={() => { close(); home ? onTopic() : onHome(); }}>
          {home ? (zh ? "三国专题" : "Three Kingdoms") : (zh ? "世界总览" : "Overview")}
        </button>}
        {children}
        <button type="button" className="atlas-edition" onClick={() => { close(); onStyle(); }}
          aria-label={zh ? "切换到" + styleName + "模式" : "Switch to " + styleName} title={styleName}>
          {collector ? <><b>{zh ? "典藏" : "Collector"}</b><ArrowLeftRight aria-hidden="true" /></> : <Moon />}<span>{styleName}</span>
        </button>
        <button type="button" className="atlas-lang" onClick={() => { close(); onLanguage(); }} aria-label={zh ? "Switch to English" : "切换到中文"}>
          <Globe2 />{zh ? "EN" : "中文"}
        </button>
        <button ref={toggle} className="atlas-menu-toggle" aria-controls="atlas-nav" aria-expanded={mobile}
          aria-label={zh ? "主菜单" : "Menu"} type="button" onClick={() => { setMenu(null); setMobile(!mobile); }}>
          {mobile ? <X /> : <Menu />}
        </button>
      </div>
    </div>
  </header>;
}
