/** 按钮样式变体定义。 */
import { cva, type VariantProps } from 'class-variance-authority'

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45',
  {
    variants: {
      variant: {
        primary:
          'bg-brand-500 text-white shadow-[0_10px_24px_-12px_rgba(255,77,0,0.9)] hover:bg-brand-600',
        dark: 'bg-ink text-paper hover:bg-ink-soft',
        outline: 'border border-ink/15 bg-transparent text-ink hover:border-ink/30 hover:bg-ink/5',
        subtle: 'bg-paper-deep text-ink hover:bg-line',
        ghost: 'text-ink hover:bg-ink/5',
        lime: 'bg-lime text-ink hover:bg-lime-soft',
        cream: 'bg-cream text-ink hover:bg-white',
        link: 'rounded-none p-0 text-ink underline decoration-ink/30 underline-offset-4 hover:decoration-ink',
      },
      size: {
        xs: 'h-8 px-3 text-[11px]',
        sm: 'h-9 px-4 text-xs',
        md: 'h-11 px-5 text-sm',
        lg: 'h-12 px-7 text-sm',
        xl: 'h-14 px-8 text-base',
        icon: 'size-10',
        iconSm: 'size-8',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  },
)

export type ButtonVariants = VariantProps<typeof buttonVariants>
