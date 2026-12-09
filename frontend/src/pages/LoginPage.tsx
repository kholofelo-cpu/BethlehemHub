
import PageHeader from '../components/layout/common/PageHeader';

const LoginPage = () => {
  return (
    <div className="auth-page">
      <PageHeader
        title="Welcome Back"
        description="Login to your BethlehemHub account."
      />

      <section className="auth-content">
        <p>Account login functionality will be implemented in the authentication task.</p>
      </section>
    </div>
  );
};

export default LoginPage;
