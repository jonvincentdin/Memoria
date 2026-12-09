import { lazy, Suspense } from 'react';
export default function dynamic(loader, options = {}) {
    const Component = lazy(async () => { const value = await loader(); return typeof value === 'function' ? { default: value } : value; });
    return function Dynamic(props) { const Loading = options.loading; return <Suspense fallback={Loading ? <Loading /> : null}><Component {...props}/></Suspense>; };
}
