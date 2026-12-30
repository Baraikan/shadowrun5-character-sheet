/* External optical/audio devices and their visual/audio enhancements (SR5 core pp. 488-492). */
(function () {
  window.SR5_GEAR_ACCESSORIES = {
    hosts: {
      'sr5-street-027': { kind: 'vision', minCapacity: 1, maxCapacity: 4, costPerCapacity: 100 },
      'sr5-street-026': { kind: 'vision', minCapacity: 1, maxCapacity: 3, costPerCapacity: 200 },
      'sr5-street-028': { kind: 'vision', minCapacity: 1, maxCapacity: 6, costPerCapacity: 50 },
      'sr5-street-024': { kind: 'vision', minCapacity: 1, maxCapacity: 3, costPerCapacity: 50 },
      'sr5-street-030': { kind: 'vision', minCapacity: 1, maxCapacity: 4, costPerCapacity: 120 },
      'sr5-street-025': { kind: 'both', minCapacity: 1, maxCapacity: 6, costPerCapacity: 100 },
      'sr5-street-042': { kind: 'audio', minCapacity: 1, maxCapacity: 3, costPerCapacity: 50, displayName: 'Ушной вкладыш (наушники-вкладыши)' },
      'sr5-street-043': { kind: 'audio', minCapacity: 1, maxCapacity: 6, costPerCapacity: 50, displayName: 'Гарнитура (наушники)' },
      'sr5-street-041': { kind: 'audio', minCapacity: 1, maxCapacity: 6, costPerCapacity: 50 },
      'sr5-street-046': { kind: 'audio', minCapacity: 1, maxCapacity: 6, costPerCapacity: 50 },
      'sr5-street-044': { kind: 'audio', minCapacity: 1, maxCapacity: 6, costPerCapacity: 100, excludeMods: ['sr5-street-047', 'sr5-street-049'] },
    },
    mods: {
      'sr5-street-034': { kind: 'vision', capacity: 1, cost: 500, avail: '+4' },
      'sr5-street-035': { kind: 'vision', capacity: 1, cost: 250, avail: '+1' },
      'sr5-street-036': { kind: 'vision', capacity: 1, cost: 25, avail: '—' },
      'sr5-street-037': { kind: 'vision', capacity: 1, cost: 2000, avail: '+4Л' },
      'sr5-street-038': { kind: 'vision', capacity: 1, cost: 500, avail: '+6' },
      'sr5-street-039': { kind: 'vision', capacityPerRating: 1, costPerRating: 500, maxRating: 3 },
      'sr5-street-040': { kind: 'vision', capacity: 1, cost: 250, avail: '+2' },
      'sr5-street-047': { kind: 'audio', capacityPerRating: 1, costPerRating: 500, maxRating: 3 },
      'sr5-street-048': { kind: 'audio', capacityPerRating: 1, costPerRating: 250, maxRating: 3 },
      'sr5-street-049': { kind: 'audio', capacity: 2, cost: 1000, avail: '+4' },
    },
  };
})();
