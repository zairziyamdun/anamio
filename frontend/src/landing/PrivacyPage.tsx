import { Link } from 'react-router';
import { useCopy } from './copy';
import { LandingLayout } from './LandingLayout';

export function PrivacyPage() {
  const { privacy } = useCopy();
  return (
    <LandingLayout>
      <article className="wrap privacy">
        <h1>{privacy.title}</h1>
        <p className="lead">{privacy.text}</p>
        {privacy.sections.map(({ title, text }) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </section>
        ))}
        <Link to="/">{privacy.home}</Link>
      </article>
    </LandingLayout>
  );
}
