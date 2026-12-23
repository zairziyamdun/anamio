import type { ReactNode } from 'react';

/** Заголовок страницы кабинета: что здесь делают и главное действие. */
export function PageHeader({ title, text, children }: {
  title: string;
  text?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="page-title">
      <div>
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>
      {children}
    </header>
  );
}
