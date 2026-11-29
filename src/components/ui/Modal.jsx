import Dialog from './Dialog'

export default function Modal({ isOpen, open, onClose, title, description, children, className }) {
  return (
    <Dialog
      open={isOpen ?? open}
      onClose={onClose}
      title={title}
      description={description}
      className={className}
    >
      {children}
    </Dialog>
  )
}
