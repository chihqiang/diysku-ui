/** 标识符生成工具。 */
import { customAlphabet } from 'nanoid'

const alphabet = '0123456789abcdefghijklmnopqrstuvwxyz'
const generator = customAlphabet(alphabet, 10)

/**
 * 生成带前缀的唯一标识符。
 */
export function createId(prefix: string): string {
  return `${prefix}_${generator()}`
}

/**
 * 生成订单编号。
 */
export function orderNumber(sequence = Math.floor(Math.random() * 90000) + 10000): string {
  return `DSK-${sequence}`
}
