class NotesApp {
    constructor() {
        this.storageKey = 'Appunti_data';
        this.currentSubject = null;
        this.notes = this.loadFromStorage();
        this.pendingAttachments = [];
        this.selectedFile = null;
        this.init();
    }

    loadFromStorage() {
        const data = localStorage.getItem(this.storageKey);
        return data ? JSON.parse(data) : {};
    }

    saveToStorage() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.notes));
    }

    addSubject(nomeMateria) {
        if (!nomeMateria.trim()) {
            alert('Inserisci il nome della materia');
            return false;
        }

        if (this.notes.hasOwnProperty(nomeMateria)) {
            alert('Questa materia esiste già. Scegli un nome diverso.');
            return false;
        }

        this.notes[nomeMateria] = [];
        this.saveToStorage();
        return true;
    }

    deleteSubject(nomeMateria) {
        if (confirm(`Sei sicuro di volere eliminare la materia "${nomeMateria}" e tutti i suoi appunti?`)) {
            delete this.notes[nomeMateria];
            this.saveToStorage();
            this.currentSubject = null;
            this.pendingAttachments = [];
            return true;
        }
        return false;
    }

    addNote(nomeMateria, titolo, contenuto) {
        if (!titolo.trim() || !contenuto.trim()) {
            alert('Compila la sezione del titolo e del contenuto.');
            return false;
        }

        const note = {
            id: Date.now(),
            titolo,
            contenuto,
            attachments: this.pendingAttachments,
            created: new Date().toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            })
        };

        this.notes[nomeMateria].push(note);
        this.saveToStorage();
        this.pendingAttachments = [];
        this.renderAttachmentPreview();
        return true;
    }

    deleteNote(nomeMateria, noteId) {
        const index = this.notes[nomeMateria].findIndex(note => note.id === noteId);
        if (index > -1) {
            this.notes[nomeMateria].splice(index, 1);
            this.saveToStorage();
            return true;
        }
        return false;
    }

    init() {
        this.setupEventListeners();
        this.renderSubjects();
    }

    setupEventListeners() {
        const subjectInput = document.getElementById('InputMateria');
        const addSubjectButton = document.getElementById('AggiungiMateriaBtn');
        const deleteSubjectButton = document.getElementById('EliminaMateriaBtn');
        const saveNoteButton = document.getElementById('CaricaAppuntiBtn');
        const titleInput = document.getElementById('TitoloAppunti');
        const contentInput = document.getElementById('ContenutoAppunti');
        const fileInput = document.getElementById('InputUploadDocumento');
        const addFileButton = document.getElementById('AggiungiFileBtn');
        const linkInput = document.getElementById('LinkDocInput');
        const addLinkButton = document.getElementById('AggiungiLinkBtn');

        addSubjectButton.addEventListener('click', () => {
            if (this.addSubject(subjectInput.value)) {
                subjectInput.value = '';
                this.renderSubjects();
            }
        });

        subjectInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                addSubjectButton.click();
            }
        });

        deleteSubjectButton.addEventListener('click', () => {
            if (this.deleteSubject(this.currentSubject)) {
                this.renderSubjects();
                this.clearNoteEditor();
            }
        });

        saveNoteButton.addEventListener('click', () => {
            const title = titleInput.value;
            const content = contentInput.value;
            if (this.addNote(this.currentSubject, title, content)) {
                titleInput.value = '';
                contentInput.value = '';
                this.renderNotes(this.currentSubject);
            }
        });

        titleInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                saveNoteButton.click();
            }
        });

        fileInput.addEventListener('change', () => {
            this.selectedFile = fileInput.files[0] || null;
            addFileButton.disabled = !this.selectedFile || !this.currentSubject;
        });

        addFileButton.addEventListener('click', () => {
            if (!this.selectedFile) {
                alert('Seleziona un file PDF prima di allegare.');
                return;
            }
            this.addPdfAttachment(this.selectedFile);
            fileInput.value = '';
            this.selectedFile = null;
            addFileButton.disabled = true;
        });

        addLinkButton.addEventListener('click', () => {
            const link = linkInput.value.trim();
            if (this.addLinkAttachment(link)) {
                linkInput.value = '';
            }
        });
    }

    addPdfAttachment(file) {
        if (file.type !== 'application/pdf') {
            alert('È possibile allegare solo file PDF.');
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            this.pendingAttachments.push({
                id: Date.now(),
                type: 'pdf',
                name: file.name,
                url: reader.result
            });
            this.renderAttachmentPreview();
        };
        reader.readAsDataURL(file);
    }

    addLinkAttachment(link) {
        if (!link) {
            alert('Inserisci il link di Google Docs.');
            return false;
        }

        try {
            const url = new URL(link);
            if (!url.hostname.includes('google.com')) {
                alert('Inserisci un link Google Docs valido.');
                return false;
            }
        } catch (error) {
            alert('Link non valido. Controlla il formato.');
            return false;
        }

        this.pendingAttachments.push({
            id: Date.now(),
            type: 'link',
            name: 'Google Docs',
            url: link
        });
        this.renderAttachmentPreview();
        return true;
    }

    renderAttachmentPreview() {
        const preview = document.getElementById('AttachmentPreview');
        preview.innerHTML = '';

        if (this.pendingAttachments.length === 0) {
            return;
        }

        this.pendingAttachments.forEach(attachment => {
            const chip = document.createElement('div');
            chip.className = 'attachment-chip';
            const label = document.createElement('span');
            label.textContent = attachment.type === 'pdf'
                ? `PDF: ${attachment.name}`
                : `Link: ${attachment.url}`;

            const removeButton = document.createElement('button');
            removeButton.className = 'btn btn-danger btn-small';
            removeButton.textContent = 'Rimuovi';
            removeButton.addEventListener('click', () => {
                this.pendingAttachments = this.pendingAttachments.filter(item => item.id !== attachment.id);
                this.renderAttachmentPreview();
            });

            chip.appendChild(label);
            chip.appendChild(removeButton);
            preview.appendChild(chip);
        });
    }

    renderSubjects() {
        const ListaMaterie = document.getElementById('ListaMaterie');
        ListaMaterie.innerHTML = '';

        const subjects = Object.keys(this.notes);

        if (subjects.length === 0) {
            ListaMaterie.innerHTML = '<p style="text-align: center; color: #002d8f; padding: 24px;">Nessuna materia ancora</p>';
            return;
        }

        subjects.forEach(subject => {
            const subjectItem = document.createElement('div');
            subjectItem.className = 'subject-item';
            if (subject === this.currentSubject) {
                subjectItem.classList.add('active');
            }
            subjectItem.textContent = subject;
            subjectItem.addEventListener('click', () => this.selectSubject(subject));
            ListaMaterie.appendChild(subjectItem);
        });
    }

    selectSubject(subjectName) {
        this.currentSubject = subjectName;
        this.renderSubjects();
        this.renderNotes(subjectName);
        this.updateNoteEditor();
    }

    renderNotes(subjectName) {
        const ListaAppunti = document.getElementById('ListaAppunti');
        ListaAppunti.innerHTML = '';

        const notes = this.notes[subjectName] || [];

        if (notes.length === 0) {
            ListaAppunti.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📚</div>
                    <p>Nessun appunto ancora. Crea il primo appunto!</p>
                </div>
            `;
            return;
        }

        notes.forEach(note => {
            const noteCard = document.createElement('div');
            noteCard.className = 'note-card';

            const attachmentsHtml = (note.attachments || []).map(attachment => {
                if (attachment.type === 'pdf') {
                    return `<a class="attachment-link" href="${attachment.url}" download="${this.escapeHtml(attachment.name)}">PDF: ${this.escapeHtml(attachment.name)}</a>`;
                }
                return `<a class="attachment-link" href="${this.escapeHtml(attachment.url)}" target="_blank" rel="noopener">Google Docs</a>`;
            }).join('');

            noteCard.innerHTML = `
                <div class="note-card-title">${this.escapeHtml(note.titolo)}</div>
                <div class="note-card-preview">${this.escapeHtml(note.contenuto)}</div>
                <div class="note-card-meta">📅 ${note.created}</div>
                ${attachmentsHtml ? `<div class="note-card-attachments"><strong>Allegati:</strong>${attachmentsHtml}</div>` : ''}
                <div class="note-card-actions">
                    <button class="btn btn-secondary" type="button">Copia</button>
                    <button class="btn btn-danger" type="button">Elimina</button>
                </div>
            `;

            const [copyButton, deleteButton] = noteCard.querySelectorAll('.note-card-actions button');
            copyButton.addEventListener('click', () => this.copyNoteContent(note.id, subjectName));
            deleteButton.addEventListener('click', () => this.deleteNoteHandler(note.id, subjectName));

            ListaAppunti.appendChild(noteCard);
        });
    }

    updateNoteEditor() {
        const isSubjectSelected = this.currentSubject !== null;

        document.getElementById('TitoloAppunti').disabled = !isSubjectSelected;
        document.getElementById('ContenutoAppunti').disabled = !isSubjectSelected;
        document.getElementById('CaricaAppuntiBtn').disabled = !isSubjectSelected;
        document.getElementById('FileUpload').disabled = !isSubjectSelected;
        document.getElementById('AggiungiFileBtn').disabled = !isSubjectSelected;
        document.getElementById('LinkDocInput').disabled = !isSubjectSelected;
        document.getElementById('AggiungiLinkBtn').disabled = !isSubjectSelected;
        document.getElementById('EliminaMateriaBtn').style.display = isSubjectSelected ? 'block' : 'none';

        if (isSubjectSelected) {
            document.getElementById('MateriaAttuale').textContent = `📖 ${this.currentSubject}`;
        } else {
            document.getElementById('MateriaAttuale').textContent = 'Seleziona una materia per iniziare';
        }
    }

    clearNoteEditor() {
        document.getElementById('TitoloAppunti').value = '';
        document.getElementById('ContenutoAppunti').value = '';
        document.getElementById('LinkDocInput').value = '';
        document.getElementById('FileUpload').value = '';
        this.pendingAttachments = [];
        this.selectedFile = null;
        this.renderAttachmentPreview();
        document.getElementById('MateriaAttuale').textContent = 'Seleziona una materia per iniziare';
        this.updateNoteEditor();
        this.renderNotes('');
    }

    deleteNoteHandler(noteId, subjectName) {
        if (confirm('Sei sicuro di voler eliminare questo appunto?')) {
            this.deleteNote(subjectName, noteId);
            this.renderNotes(subjectName);
        }
    }

    copyNoteContent(noteId, subjectName) {
        const note = this.notes[subjectName].find(n => n.id === noteId);
        if (note) {
            const text = `${note.titolo}\n\n${note.contenuto}`;
            navigator.clipboard.writeText(text).then(() => {
                alert('Contenuto copiato negli appunti!');
            }).catch(() => {
                alert('Non è stato possibile copiare il contenuto.');
            });
        }
    }

    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return String(text).replace(/[&<>"']/g, m => map[m]);
    }
}

let app;
document.addEventListener('DOMContentLoaded', () => {
    app = new NotesApp();
});
