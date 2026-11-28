import { useEffect, useState } from "react";
import { AppShell, type CaseTab, type MainRoute } from "@/components/AppShell";
import { EmptyState } from "@/components/StatusStates";
import { AppStoreProvider, useAppStore } from "@/lib/store";
import { AssistantPage } from "@/pages/AssistantPage";
import { CaseOverviewPage } from "@/pages/CaseOverviewPage";
import { CasesPage } from "@/pages/CasesPage";
import { CaseTimelinePage } from "@/pages/CaseTimelinePage";
import { DashboardPage } from "@/pages/DashboardPage";
import { CaseEclPage } from "@/pages/EclPages";
import { CaseEvidencePage } from "@/pages/EvidencePages";
import { CaseIntelligencePage } from "@/pages/IntelligencePages";
import { LandingPage } from "@/pages/LandingPage";
import { LoginPage } from "@/pages/LoginPage";
import { ReportsPage } from "@/pages/ReportsPage";

interface NavState {
  route: MainRoute;
  caseId: string | null;
  caseTab: CaseTab;
}

const VALID_ROUTES: MainRoute[] = ["dashboard", "cases"];
const VALID_TABS: CaseTab[] = [
  "overview",
  "evidence",
  "timeline",
  "intelligence",
  "ecl",
  "assistant",
  "reports",
];

function parseHash(): NavState {
  const raw = window.location.hash.replace(/^#\/?/, "");
  const parts = raw.split("/").filter(Boolean);
  if (parts[0] === "cases" && parts[1]) {
    const tab = VALID_TABS.includes(parts[2] as CaseTab) ? (parts[2] as CaseTab) : "overview";
    return { route: "cases", caseId: parts[1], caseTab: tab };
  }
  const route = VALID_ROUTES.includes(parts[0] as MainRoute)
    ? (parts[0] as MainRoute)
    : "dashboard";
  return { route, caseId: null, caseTab: "overview" };
}

function isLandingHash(): boolean {
  const raw = window.location.hash.replace(/^#\/?/, "").trim();
  return raw === "" || raw === "landing" || raw === "home";
}

function CasebreakRouter() {
  const { isAuthenticated, cases } = useAppStore();
  const [nav, setNav] = useState<NavState>(parseHash);
  const [showLanding, setShowLanding] = useState<boolean>(isLandingHash);

  useEffect(() => {
    const onHash = () => {
      setShowLanding(isLandingHash());
      setNav(parseHash());
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (isAuthenticated && window.location.hash === "#/login") {
      window.location.hash = "#/dashboard";
      setShowLanding(false);
      setNav({ route: "dashboard", caseId: null, caseTab: "overview" });
    }
  }, [isAuthenticated]);

  const openAppFromLanding = () => {
    window.location.hash = isAuthenticated ? "#/dashboard" : "#/login";
    setShowLanding(false);
  };

  if (showLanding) {
    return <LandingPage onOpenApp={openAppFromLanding} />;
  }

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const navigateMain = (route: MainRoute) => {
    window.location.hash = `#/${route}`;
    setNav({ route, caseId: null, caseTab: "overview" });
  };

  const openCase = (caseId: string, caseTab: CaseTab = "overview") => {
    window.location.hash = `#/cases/${caseId}/${caseTab}`;
    setNav({ route: "cases", caseId, caseTab });
  };

  const activeCase = nav.caseId ? cases.find((c) => c.id === nav.caseId) ?? null : null;

  let content: React.ReactNode;
  if (nav.caseId && !activeCase) {
    content = (
      <EmptyState
        title="Case not found"
        description="This case may have been deleted or does not exist."
        actionLabel="Back to Cases"
        onAction={() => navigateMain("cases")}
      />
    );
  } else if (activeCase) {
    switch (nav.caseTab) {
      case "evidence":
        content = <CaseEvidencePage caseId={activeCase.id} />;
        break;
      case "timeline":
        content = <CaseTimelinePage caseId={activeCase.id} />;
        break;
      case "intelligence":
        content = <CaseIntelligencePage caseId={activeCase.id} />;
        break;
      case "ecl":
        content = <CaseEclPage caseId={activeCase.id} />;
        break;
      case "assistant":
        content = <AssistantPage scopedCaseId={activeCase.id} />;
        break;
      case "reports":
        content = <ReportsPage scopedCaseId={activeCase.id} />;
        break;
      default:
        content = (
          <CaseOverviewPage
            caseItem={activeCase}
            onSelectTab={(tab) => openCase(activeCase.id, tab)}
          />
        );
    }
  } else {
    switch (nav.route) {
      case "cases":
        content = <CasesPage onOpenCase={openCase} />;
        break;
      default:
        content = <DashboardPage onOpenCase={openCase} onNavigate={navigateMain} />;
    }
  }

  return (
    <AppShell
      route={nav.route}
      activeCase={activeCase}
      caseTab={nav.caseTab}
      onNavigate={navigateMain}
      onSelectCaseTab={(tab) => activeCase && openCase(activeCase.id, tab)}
    >
      {content}
    </AppShell>
  );
}

export function App() {
  return (
    <AppStoreProvider>
      <CasebreakRouter />
    </AppStoreProvider>
  );
}

export default App;
