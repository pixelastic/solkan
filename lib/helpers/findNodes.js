import { _ } from 'golgoth';

export let __;

/**
 * Find the nodes of some types in an AST, however deeply nested. The search does
 * not go inside a matching node
 * @param {object} node - Any part of the AST
 * @param {Array<string>} types - Node types to find
 * @returns {Array<object>} The matching nodes, possibly listed more than once
 */
export function findNodes(node, types) {
  if (!_.isObject(node)) {
    return [];
  }
  if (types.includes(node.type)) {
    return [node];
  }
  return _.flatMap(__.getChildren(node), (child) => findNodes(child, types));
}

__ = {
  /**
   * Get every value held by a node. unbash computes many of them lazily, through
   * getters that values() skips
   * @param {object} node - Any part of the AST
   * @returns {Array<*>} The values
   */
  getChildren(node) {
    const prototype = Object.getPrototypeOf(node);
    if (_.isArray(node) || !prototype || prototype === Object.prototype) {
      return _.values(node);
    }
    const getters = _.chain(Object.getOwnPropertyDescriptors(prototype))
      .pickBy('get')
      .keys()
      .map((key) => node[key])
      .value();
    return [..._.values(node), ...getters];
  },
};
