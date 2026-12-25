// Router state that tells the order page how the customer got there. It only changes what is shown around the order;
// the order itself always comes from the API.
export interface OrderPageState {
  fromList?: boolean
  justPlaced?: boolean
}

export const FROM_ORDER_LIST: OrderPageState = { fromList: true }
export const JUST_PLACED: OrderPageState = { justPlaced: true }
