import { ref, shallowRef } from 'vue'

export function usePublicationEditor() {
  const editorOpen = ref(false)
  const editingPublication = shallowRef(null)

  function openEditor(publication = null) {
    editingPublication.value = publication
    editorOpen.value = true
  }

  return { editorOpen, editingPublication, openEditor }
}
