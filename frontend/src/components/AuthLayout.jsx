import Logo from './Logo';

export default function AuthLayout({ title, text, features, children }) {
  return (
    <div className="auth">
      <div className="auth__brand">
        <Logo />

        <div className="auth__brand-body">
          <h1>{title}</h1>
          <p>{text}</p>
          <ul className="feature-list">
            {features.map((feature) => (
              <li key={feature.text}>
                <span className="dot">{feature.dot}</span> {feature.text}
              </li>
            ))}
          </ul>
        </div>

        <div className="auth__brand-footer">© 2026 DocFlow. Все права защищены.</div>
      </div>

      <div className="auth__panel">{children}</div>
    </div>
  );
}
