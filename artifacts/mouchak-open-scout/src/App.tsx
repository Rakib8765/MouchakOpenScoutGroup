import { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Redirect, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { LangProvider } from '@/lib/i18n';
import { ThemeProvider } from '@/lib/content';
import { SiteLayout } from '@/components/site';
import {
  AboutPage, ContactPage, DetailPage, HomePage, JoinPage, ListPage, NewsPage, NoticesPage, NotFoundPage, SectionPage, SectionsPage,
} from '@/pages/public';
import { AdminPage } from '@/pages/admin';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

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
          <Route path="/news" component={NewsPage} />
          <Route path="/news/:id">{() => <DetailPage kind="news" back="/news" label="news" />}</Route>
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
      <Route path="/sign-in/*?"><Redirect to="/admin" /></Route>
      <Route path="/sign-up/*?"><Redirect to="/admin" /></Route>
      <Route path="/admin/*?">{() => <RoutedErrorBoundary><AdminPage /></RoutedErrorBoundary>}</Route>
      <Route><PublicRoutes /></Route>
    </Switch>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <QueryClientProvider client={queryClient}>
        <LangProvider>
          <ThemeProvider>
            <TooltipProvider>
              <AppRoutes />
              <Toaster />
            </TooltipProvider>
          </ThemeProvider>
        </LangProvider>
      </QueryClientProvider>
    </WouterRouter>
  );
}

export default App;
