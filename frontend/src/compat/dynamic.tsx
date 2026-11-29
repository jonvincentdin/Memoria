import { lazy, Suspense, type ComponentType } from 'react'
export default function dynamic<T extends object = object>(loader: () => Promise<{ default: ComponentType<T> } | ComponentType<T>>, options: { ssr?: boolean; loading?: ComponentType } = {}) {
  const Component = lazy(async () => { const value = await loader(); return typeof value === 'function' ? { default: value } : value }) as ComponentType<T>
  return function Dynamic(props: T) { const Loading = options.loading; return <Suspense fallback={Loading ? <Loading /> : null}><Component {...props} /></Suspense> }
}
