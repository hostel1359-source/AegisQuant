/**
 * One mark per safety check, drawn in a 24 x 24 box.
 * The same path is stamped on the back of the 3D coin and shown beside the check in the table.
 */
export const CHECK_GLYPHS: Record<string, string> = {
  // closed die: no new coins can be struck
  'mint-auth': 'M5 4h14v5H5zM8 9v4h8V9M4 20h16M7 16.5h10',
  // open padlock: wallets cannot be frozen
  'freeze-auth': 'M5 11h14v9H5zM8 11V7.5a4 4 0 0 1 7.7-1.6M12 14.5v2.5',
  // pool depth
  'lp-depth': 'M3 7c3-2.6 6 2.6 9 0s6 2.6 9 0M3 12.5c3-2.6 6 2.6 9 0s6 2.6 9 0M3 18c3-2.6 6 2.6 9 0s6 2.6 9 0',
  // many separate holders
  'holder-spread':
    'M12 4.2a2 2 0 1 0 .01 0M5.5 10a2 2 0 1 0 .01 0M18.5 10a2 2 0 1 0 .01 0M8 16.4a2 2 0 1 0 .01 0M16 16.4a2 2 0 1 0 .01 0',
  // buyers outweigh sellers
  orderflow: 'M8 20V5M3.8 9.2 8 5l4.2 4.2M17 9v7.5M14 13.6l3 3 3-3',
  // a trend above noise
  'null-mc': 'M3 18l5-6 4 3 8-10M15 5h5v5',
};
