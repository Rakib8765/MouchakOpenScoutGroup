import { useEffect, useRef, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { ClerkProvider, SignIn, SignUp, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { LangProvider } from '@/lib/i18n';
import { ThemeProvider, useSeo } from '@/lib/content';
import { Emblem, SiteLayout, Topo } from '@/components/site';
import {
  AboutPage, ContactPage, DetailPage, HomePage, JoinPage, ListPage, NoticesPage, NotFoundPage, SectionPage, SectionsPage,
} from '@/pages/public';
import { AdminPage } from '@/pages/admin';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || '/'
    : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: 'clerk',
  options: {
    logoPlacement: 'inside' as const,
    logoLinkUrl: basePath || '/',
    logoImageUrl: `${window.location.origin}${basePath}/images/scout-emblem.png`,
  },
  variables: {
    colorPrimary: '#071a12',
    colorForeground: '#071a12',
    colorMutedForeground: '#3c5a4b',
    colorDanger: '#c3271b',
    colorBackground: '#fbfcf8',
    colorInput: '#f3f6ee',
    colorInputForeground: '#071a12',
    colorNeutral: '#071a12',
    fontFamily: '"Hind Siliguri", "Bricolage Grotesque", sans-serif',
    borderRadius: '0.9rem',
  },
  elements: {
    rootBox: 'w-full flex justify-center',
    cardBox: 'bg-[#fbfcf8] rounded-[2rem] w-[440px] max-w-full overflow-hidden shadow-[0_30px_80px_-30px_rgba(0,0,0,0.7)] border-4 border-[#e5f500]',
    card: '!shadow-none !border-0 !bg-transparent !rounded-none',
    footer: '!shadow-none !border-0 !bg-transparent !rounded-none',
    headerTitle: 'font-["Bricolage_Grotesque"] text-2xl font-extrabold text-[#071a12]',
    headerSubtitle: 'text-[#3c5a4b]',
    socialButtonsBlockButtonText: 'text-[#071a12] font-semibold',
    formFieldLabel: 'text-[#071a12] font-semibold',
    footerActionLink: 'text-[#087a43] font-bold hover:text-[#071a12]',
    footerActionText: 'text-[#3c5a4b]',
    dividerText: 'text-[#3c5a4b]',
    identityPreviewEditButton: 'text-[#087a43]',
    formFieldSuccessText: 'text-[#087a43]',
    alertText: 'text-[#071a12]',
    logoBox: 'h-16 justify-center',
    logoImage: 'h-16 w-auto',
    socialButtonsBlockButton: 'border-2 border-[#d3dccc] rounded-full hover:border-[#087a43]',
    formButtonPrimary: 'bg-[#071a12] text-[#e5f500] rounded-full font-bold hover:bg-[#0c2a1c]',
    formFieldInput: 'rounded-xl border-2 border-[#d3dccc] bg-[#f3f6ee] text-[#071a12]',
    footerAction: 'justify-center',
    dividerLine: 'bg-[#d3dccc]',
    alert: 'rounded-xl border border-[#e5f500] bg-[#fbfde0]',
    otpCodeFieldInput: 'border-2 border-[#d3dccc] text-[#071a12]',
    formFieldRow: 'gap-3',
    main: 'gap-5',
  },
};

function AuthShell({ children, title }: { children: ReactNode; title: string }) {
  useSeo(title, 'Admin sign in for Mouchak Open Scout Group. Use the connected Gmail account on the admin allowlist.');
  return (
    <div className="relative flex min-h-[100dvh] flex-col items-center justify-center gap-6 overflow-hidden bg-forest px-4 py-10">
      <Topo className="absolute inset-0 h-full w-full text-scout/40" />
      <Link href="/" className="relative flex items-center gap-3 text-paper" data-testid="link-auth-home">
        <Emblem className="h-10 w-10" />
        <span className="font-display font-bold">Mouchak Open Scout Group</span>
      </Link>
      <div className="relative w-full">{children}</div>
      <p className="relative max-w-sm text-center text-sm text-paper/60">
        Admin access is limited to the connected Gmail account on the admin allowlist, with a verified email.
      </p>
    </div>
  );
}

function SignInPage() {
  return (
    <AuthShell title="Sign in">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} forceRedirectUrl={`${basePath}/admin`} />
    </AuthShell>
  );
}

function SignUpPage() {
  return (
    <AuthShell title="Create account">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} forceRedirectUrl={`${basePath}/admin`} />
    </AuthShell>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);
  return null;
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function PublicRoutes() {
  return (
    <SiteLayout>
      <RoutedErrorBoundary>
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/about" component={AboutPage} />
          <Route path="/leadership">{() => <ListPage kind="leadership" />}</Route>
          <Route path="/leadership/:id">{() => <DetailPage kind="leadership" back="/leadership" label="leadership" />}</Route>
          <Route path="/sections" component={SectionsPage} />
          <Route path="/sections/cub">{() => <SectionPage kind="cub" />}</Route>
          <Route path="/sections/scout">{() => <SectionPage kind="scout" />}</Route>
          <Route path="/sections/rover">{() => <SectionPage kind="rover" />}</Route>
          <Route path="/sections/cub/:id">{() => <DetailPage kind="cub" back="/sections/cub" label="cub" />}</Route>
          <Route path="/sections/scout/:id">{() => <DetailPage kind="scout" back="/sections/scout" label="scout" />}</Route>
          <Route path="/sections/rover/:id">{() => <DetailPage kind="rover" back="/sections/rover" label="rover" />}</Route>
          <Route path="/activities">{() => <ListPage kind="activities" />}</Route>
          <Route path="/activities/:id">{() => <DetailPage kind="activities" back="/activities" label="activities" />}</Route>
          <Route path="/awards">{() => <ListPage kind="awards" />}</Route>
          <Route path="/awards/:id">{() => <DetailPage kind="awards" back="/awards" label="awards" />}</Route>
          <Route path="/learning">{() => <ListPage kind="learning" />}</Route>
          <Route path="/learning/:id">{() => <DetailPage kind="learning" back="/learning" label="learning" />}</Route>
          <Route path="/gallery">{() => <ListPage kind="gallery" />}</Route>
          <Route path="/gallery/:id">{() => <DetailPage kind="gallery" back="/gallery" label="gallery" />}</Route>
          <Route path="/notices" component={NoticesPage} />
          <Route path="/notices/:id">{() => <DetailPage kind="notices" back="/notices" label="notices" />}</Route>
          <Route path="/contact" component={ContactPage} />
          <Route path="/join" component={JoinPage} />
          <Route component={NotFoundPage} />
        </Switch>
      </RoutedErrorBoundary>
    </SiteLayout>
  );
}

function AppRoutes() {
  return (
    <Switch>
      <Route path="/sign-in/*?" component={SignInPage} />
      <Route path="/sign-up/*?" component={SignUpPage} />
      <Route path="/admin/*?">{() => <RoutedErrorBoundary><AdminPage /></RoutedErrorBoundary>}</Route>
      <Route><PublicRoutes /></Route>
    </Switch>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();
  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      localization={{
        signIn: { start: { title: 'Admin sign in', subtitle: 'Use the group\u2019s connected Gmail address' } },
        signUp: { start: { title: 'Create admin account', subtitle: 'Only the connected Gmail address gets admin access' } },
      }}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <LangProvider>
          <ThemeProvider>
            <TooltipProvider>
              <AppRoutes />
              <Toaster />
            </TooltipProvider>
          </ThemeProvider>
        </LangProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
