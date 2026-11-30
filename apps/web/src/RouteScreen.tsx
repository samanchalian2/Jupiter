import { Component, Suspense, type ReactNode } from 'react';
import { Button, LoadingState } from './ui';

class RouteErrorBoundary extends Component<{children:ReactNode},{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){
    return this.state.failed?<section className="card">
      <p className="error" role="alert">این بخش بارگذاری نشد.</p>
      <Button type="button" variant="secondary" onClick={()=>window.location.reload()}>بارگذاری دوبارهٔ صفحه</Button>
    </section>:this.props.children;
  }
}
export function RouteScreen({children,label='در حال آماده‌سازی این بخش…'}:{children:ReactNode;label?:string}){
  return <RouteErrorBoundary><Suspense fallback={<LoadingState label={label}/>}>{children}</Suspense></RouteErrorBoundary>;
}
