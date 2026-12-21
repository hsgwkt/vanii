export type H<T> = (type: unknown, props: Record<string, unknown>, ...children: unknown[]) => T;

export interface Build {
  bind<T>(h: H<T>): (strings: TemplateStringsArray, ...values: unknown[]) => T;
}
