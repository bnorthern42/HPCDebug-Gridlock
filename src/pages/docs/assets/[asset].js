import {readAssetBytes} from '../../../../tooling/lib/docs/assets.js';
import {documentation} from '../../../content/documentation.js';

export function getStaticPaths() {
  return documentation.assets.map((asset) => ({
    params: {asset: asset.name}, props: {asset},
  }));
}

export function GET({props: {asset}}) {
  const bytes = readAssetBytes(import.meta.env.DOCS_ASSET_ROOT, asset);
  return new Response(bytes, {
    headers: {'Content-Type': asset.mediaType, 'X-Content-Type-Options': 'nosniff'},
  });
}
