import { embed } from '@retikz/vanilla';
import type { InputEmbed } from '@retikz/vanilla';

import type { InputArc } from './arc';
import { arcInputEmbedAdapter } from './arc';
import type { InputCircle } from './circle';
import { circleInputEmbedAdapter } from './circle';
import type { InputEllipse } from './ellipse';
import { ellipseInputEmbedAdapter } from './ellipse';
import type { InputPolygon } from './polygon';
import { polygonInputEmbedAdapter } from './polygon';
import type { InputRectangle } from './rectangle';
import { rectangleInputEmbedAdapter } from './rectangle';
import type { InputSector } from './sector';
import { sectorInputEmbedAdapter } from './sector';
import type { InputStar } from './star';
import { starInputEmbedAdapter } from './star';

/** Standard 形状家族的 Vanilla 作者入口 */
export const shape = Object.freeze({
  /** 创建 Circle，显式身份同时用于 embed 与最终路径 */
  circle: (input: InputCircle): InputEmbed<InputCircle> =>
    embed({
      adapter: circleInputEmbedAdapter,
      ...(input.id === undefined ? {} : { id: input.id }),
      props: input,
    }),
  /** 创建 Ellipse，显式身份同时用于 embed 与最终路径 */
  ellipse: (input: InputEllipse): InputEmbed<InputEllipse> =>
    embed({
      adapter: ellipseInputEmbedAdapter,
      ...(input.id === undefined ? {} : { id: input.id }),
      props: input,
    }),
  /** 创建 Rectangle，显式身份同时用于 embed 与最终路径 */
  rectangle: (input: InputRectangle): InputEmbed<InputRectangle> =>
    embed({
      adapter: rectangleInputEmbedAdapter,
      ...(input.id === undefined ? {} : { id: input.id }),
      props: input,
    }),
  /** 创建 Polygon，显式身份同时用于 embed 与最终路径 */
  polygon: (input: InputPolygon): InputEmbed<InputPolygon> =>
    embed({
      adapter: polygonInputEmbedAdapter,
      ...(input.id === undefined ? {} : { id: input.id }),
      props: input,
    }),
  /** 创建 Star，显式身份同时用于 embed 与最终路径 */
  star: (input: InputStar): InputEmbed<InputStar> =>
    embed({
      adapter: starInputEmbedAdapter,
      ...(input.id === undefined ? {} : { id: input.id }),
      props: input,
    }),
  /** 创建 Arc，显式身份同时用于 embed 与最终路径 */
  arc: (input: InputArc): InputEmbed<InputArc> =>
    embed({
      adapter: arcInputEmbedAdapter,
      ...(input.id === undefined ? {} : { id: input.id }),
      props: input,
    }),
  /** 创建 Sector，显式身份同时用于 embed 与最终路径 */
  sector: (input: InputSector): InputEmbed<InputSector> =>
    embed({
      adapter: sectorInputEmbedAdapter,
      ...(input.id === undefined ? {} : { id: input.id }),
      props: input,
    }),
});
