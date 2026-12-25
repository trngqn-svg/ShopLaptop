// Shared by the header row, the lines and the skeleton, so the columns always line up. Below 42rem a line stacks:
// picture, text and bin on top, quantity and total underneath.
export const cartRow =
  'grid grid-cols-[6rem_minmax(0,1fr)_auto] gap-x-4 gap-y-3 @2xl:grid-cols-[6rem_minmax(0,1fr)_8rem_8.5rem_2.25rem]'
export const cartQuantityCell = 'col-span-2 col-start-1 row-start-2 @2xl:col-span-1 @2xl:col-start-3 @2xl:row-start-1'
export const cartTotalCell = 'col-span-2 col-start-2 row-start-2 justify-self-end @2xl:col-span-1 @2xl:col-start-4 @2xl:row-start-1'
export const cartRemoveCell = 'col-start-3 row-start-1 @2xl:col-start-5'
