import 'styled-components';
import type { LotusTheme } from 'lotus-ui';

declare module 'styled-components' {
  export interface DefaultTheme extends LotusTheme {}
}
