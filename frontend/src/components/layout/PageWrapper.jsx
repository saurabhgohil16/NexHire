import AppShell from './AppShell';

const PageWrapper = ({ children, fullWidth = false }) => (
  <AppShell fullWidth={fullWidth}>{children}</AppShell>
);

export default PageWrapper;
