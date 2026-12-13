// Local ESLint plugin enforcing the feature-sliced import boundaries:
//  - a feature may import another feature only through its public API (features/<x> or features/<x>/index)
//    — and in practice features should not import each other at all (they talk through the store);
//  - app/ may import a feature only through features/<x>/index.ts;
//  - shared/ must not import features (type-only imports of RootState/AppDispatch from app/ are allowed).
import path from 'node:path';

const SRC_SEGMENT = `${path.sep}src${path.sep}`;

/** Returns the path relative to src/ split into segments, or null if outside src/. */
function srcSegments(absPath) {
  const idx = absPath.lastIndexOf(SRC_SEGMENT);
  if (idx === -1) return null;
  return absPath.slice(idx + SRC_SEGMENT.length).split(path.sep);
}

function stripExt(name) {
  return name.replace(/\.(tsx?|jsx?)$/, '');
}

/** True if target segments point at features/<x> or features/<x>/index. */
function isFeaturePublicApi(seg) {
  if (seg.length === 2) return true;
  return seg.length === 3 && stripExt(seg[2]) === 'index';
}

const featureImports = {
  meta: {
    type: 'problem',
    docs: { description: 'Enforce feature boundaries between app/, features/ and shared/' },
    schema: [],
    messages: {
      crossFeature:
        "Feature '{{from}}' must not reach into feature '{{to}}' internals ('{{source}}'). Use features/{{to}}/index.ts or communicate via the store.",
      appDeep:
        "app/ must import feature '{{to}}' only through its public API (features/{{to}}/index.ts), not '{{source}}'.",
      sharedToFeature: "shared/ must not import features ('{{source}}').",
    },
  },
  create(context) {
    const filename = context.filename ?? context.getFilename();
    const fromSeg = srcSegments(filename);
    if (!fromSeg) return {};

    function check(node, source) {
      if (typeof source !== 'string' || !source.startsWith('.')) return;
      const resolved = path.resolve(path.dirname(filename), source);
      const toSeg = srcSegments(resolved);
      if (!toSeg || toSeg[0] !== 'features' || toSeg.length < 2) return;

      const toFeature = toSeg[1];
      const data = { source, to: toFeature };

      if (fromSeg[0] === 'shared') {
        context.report({ node, messageId: 'sharedToFeature', data });
        return;
      }
      if (fromSeg[0] === 'app' && !isFeaturePublicApi(toSeg)) {
        context.report({ node, messageId: 'appDeep', data });
        return;
      }
      if (fromSeg[0] === 'features') {
        const fromFeature = fromSeg[1];
        if (fromFeature !== toFeature && !isFeaturePublicApi(toSeg)) {
          context.report({ node, messageId: 'crossFeature', data: { ...data, from: fromFeature } });
        }
      }
    }

    return {
      ImportDeclaration(node) {
        check(node.source, node.source.value);
      },
      ExportNamedDeclaration(node) {
        if (node.source) check(node.source, node.source.value);
      },
      ExportAllDeclaration(node) {
        check(node.source, node.source.value);
      },
      ImportExpression(node) {
        if (node.source.type === 'Literal') check(node.source, node.source.value);
      },
    };
  },
};

export default {
  meta: { name: 'boundaries' },
  rules: { 'feature-imports': featureImports },
};
