import {Header} from '@/components/site/Header';
import {Footer} from '@/components/site/Footer';
import {NotFoundView} from '@/components/states/NotFoundView';

export default function NotFound() {
  return (<><Header /><main id="main"><NotFoundView /></main><Footer /></>);
}
