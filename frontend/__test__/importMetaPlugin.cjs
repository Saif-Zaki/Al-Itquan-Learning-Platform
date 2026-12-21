module.exports = function importMetaEnvPlugin({ types: t }) {
  return {
    visitor: {
      MetaProperty(p) {
        if (p.node.meta.name === 'import' && p.node.property.name === 'meta') {
          p.replaceWith(
            t.objectExpression([
              t.objectProperty(
                t.identifier('env'),
                t.memberExpression(t.identifier('process'), t.identifier('env')),
              ),
            ]),
          );
        }
      },
    },
  };
};
