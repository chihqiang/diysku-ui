/** 设计文件菜单组件。 */
<script setup lang="ts">
import { Download, Ellipsis, Trash2, Upload } from 'lucide-vue-next'
import {
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuRoot,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from 'reka-ui'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'

const emit = defineEmits<{
  import: [text: string]
  export: []
  clear: []
}>()
const { t } = useI18n()
const input = ref<HTMLInputElement | null>(null)

/**
 * 打开文件选择器以导入设计。
 */
function chooseImport(): void {
  input.value?.click()
}

/**
 * 读取导入文件并恢复设计。
 */
async function onFile(event: Event): Promise<void> {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  const text = await file.text()
  emit('import', text)
  ;(event.target as HTMLInputElement).value = ''
}
</script>

<template>
  <div>
    <input
      ref="input"
      type="file"
      accept="application/json,.json,.diys"
      class="hidden"
      @change="onFile"
    />
    <DropdownMenuRoot>
      <DropdownMenuTrigger
        class="grid size-9 place-items-center rounded-full text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper"
        :aria-label="t('studio.fileMenu')"
      >
        <Ellipsis class="size-4" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuPortal>
        <DropdownMenuContent
          :side-offset="10"
          align="end"
          class="z-[90] w-52 rounded-2xl border border-line bg-cream p-1.5 shadow-lift data-[state=open]:animate-fade-in"
        >
          <DropdownMenuItem
            class="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-ink outline-none select-none data-[highlighted]:bg-paper-deep"
            @select="chooseImport"
          >
            <Upload class="size-3.5 text-ink-muted" aria-hidden="true" />
            {{ t('studio.importDesign') }}
          </DropdownMenuItem>
          <DropdownMenuItem
            class="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-ink outline-none select-none data-[highlighted]:bg-paper-deep"
            @select="emit('export')"
          >
            <Download class="size-3.5 text-ink-muted" aria-hidden="true" />
            {{ t('studio.saveAsFile') }}
          </DropdownMenuItem>
          <DropdownMenuSeparator class="my-1 h-px bg-line" />
          <DropdownMenuItem
            class="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-red-600 outline-none select-none data-[highlighted]:bg-red-50"
            @select="emit('clear')"
          >
            <Trash2 class="size-3.5" aria-hidden="true" />
            {{ t('studio.clearCanvas') }}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenuPortal>
    </DropdownMenuRoot>
  </div>
</template>
