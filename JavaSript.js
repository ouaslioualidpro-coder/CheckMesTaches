        // État global de l'application
        let projects = JSON.parse(localStorage.getItem('projects')) || [];
        let currentProject = null;
        let selectedPriority = 'medium';

        // Initialisation
        document.addEventListener('DOMContentLoaded', function() {
            loadProjects();
            if (projects.length > 0) {
                selectProject(projects[0].id);
            }
        });

        // Gestion des projets
        function showProjectModal() {
            document.getElementById('projectModal').classList.add('active');
        }

        function hideProjectModal() {
            document.getElementById('projectModal').classList.remove('active');
            document.getElementById('projectName').value = '';
            document.getElementById('projectDescription').value = '';
            selectedPriority = 'medium';
            updatePrioritySelector();
        }

        function selectPriority(priority, element) {
            selectedPriority = priority;
            document.querySelectorAll('.priority-option').forEach(option => {
                option.classList.remove('selected');
            });
            element.classList.add('selected');
        }

        function updatePrioritySelector() {
            document.querySelectorAll('.priority-option').forEach(option => {
                option.classList.remove('selected');
            });
            document.querySelector(`.priority-${selectedPriority}`).classList.add('selected');
        }

        function createProject(event) {
            event.preventDefault();
            
            const project = {
                id: Date.now().toString(),
                name: document.getElementById('projectName').value,
                description: document.getElementById('projectDescription').value,
                priority: selectedPriority,
                items: [],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            projects.push(project);
            saveProjects();
            loadProjects();
            selectProject(project.id);
            hideProjectModal();
        }

        function loadProjects() {
            const projectList = document.getElementById('projectList');
            projectList.innerHTML = '';

            projects.forEach(project => {
                const completedItems = project.items.filter(item => item.completed).length;
                const totalItems = project.items.length;
                const progress = totalItems > 0 ? (completedItems / totalItems) * 100 : 0;

                const li = document.createElement('li');
                li.className = 'project-item';
                li.onclick = () => selectProject(project.id);
                
                const priorityEmoji = {
                    high: '🔥',
                    medium: '⚡',
                    low: '🌱'
                };

                li.innerHTML = `
                    <div class="project-title">${priorityEmoji[project.priority]} ${project.name}</div>
                    <div class="project-progress">
                        <span>${completedItems}/${totalItems} tâches</span>
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${progress}%"></div>
                        </div>
                    </div>
                `;

                projectList.appendChild(li);
            });
        }

        function selectProject(projectId) {
            currentProject = projects.find(p => p.id === projectId);
            if (!currentProject) return;

            // Mettre à jour l'apparence de la liste
            document.querySelectorAll('.project-item').forEach(item => {
                item.classList.remove('active');
            });
            event?.target.closest('.project-item')?.classList.add('active');

            renderWorkspace();
        }

        function renderWorkspace() {
            if (!currentProject) return;

            const workspace = document.getElementById('workspace');
            workspace.innerHTML = `
                <div class="workspace-header">
                    <div>
                        <h1 class="workspace-title">${currentProject.name}</h1>
                        <p style="color: #7f8c8d; margin-top: 5px;">${currentProject.description}</p>
                    </div>
                    <div class="toolbar">
                        <button class="btn btn-primary" onclick="addTextItem()">📝 Texte</button>
                        <button class="btn btn-primary" onclick="addChecklistItem()">✅ Tâche</button>
                        <button class="btn btn-primary" onclick="addImageItem()">🖼️ Image</button>
                        <button class="btn btn-primary" onclick="addFileItem()">📎 Fichier</button>
                        <button class="btn btn-secondary" onclick="deleteProject()">🗑️ Supprimer</button>
                    </div>
                </div>
                <div id="projectItems" class="checklist">
                    ${renderItems()}
                </div>
            `;

            // Rendre les items draggables
            initializeDragAndDrop();
        }

        function renderItems() {
            if (!currentProject.items.length) {
                return `
                    <div class="empty-state" style="margin-top: 50px;">
                        <h3>📋 Ton projet est vide</h3>
                        <p>Ajoute des éléments pour commencer à organiser tes idées !</p>
                    </div>
                `;
            }

            return currentProject.items.map(item => renderItem(item)).join('');
        }

        function renderItem(item) {
            const itemClass = item.completed ? 'completed' : '';
            
            switch (item.type) {
                case 'text':
                    return `
                        <div class="checklist-item ${itemClass}" data-id="${item.id}">
                            <div class="item-header">
                                <span class="drag-handle">⋮⋮</span>
                                <div class="item-content" style="flex: 1;">
                                    <textarea class="text-element" 
                                        style="color: ${item.style?.color || '#333'}; 
                                               font-size: ${item.style?.fontSize || '16'}px;
                                               font-weight: ${item.style?.fontWeight || 'normal'};
                                               background: ${item.style?.background || 'transparent'};"
                                        oninput="updateItemContent('${item.id}', this.value)"
                                        placeholder="Tape ton texte ici...">${item.content}</textarea>
                                </div>
                                <div class="item-actions">
                                    <button class="action-btn" onclick="showStylePanel('${item.id}', event)" title="Styliser">🎨</button>
                                    <button class="action-btn" onclick="deleteItem('${item.id}')" title="Supprimer">🗑️</button>
                                </div>
                            </div>
                            ${renderStylePanel(item.id)}
                        </div>
                    `;
                    
                case 'checklist':
                    return `
                        <div class="checklist-item ${itemClass}" data-id="${item.id}">
                            <div class="item-header">
                                <span class="drag-handle">⋮⋮</span>
                                <div class="item-checkbox ${item.completed ? 'checked' : ''}" 
                                     onclick="toggleItem('${item.id}')"></div>
                                <div class="item-content" style="flex: 1;">
                                    <input type="text" class="text-element" 
                                           value="${item.content}" 
                                           oninput="updateItemContent('${item.id}', this.value)"
                                           placeholder="Décris ta tâche..."
                                           style="text-decoration: ${item.completed ? 'line-through' : 'none'};">
                                </div>
                                <div class="item-actions">
                                    <button class="action-btn" onclick="deleteItem('${item.id}')" title="Supprimer">🗑️</button>
                                </div>
                            </div>
                        </div>
                    `;
                    
                case 'image':
                    return `
                        <div class="checklist-item ${itemClass}" data-id="${item.id}">
                            <div class="item-header">
                                <span class="drag-handle">⋮⋮</span>
                                <div class="item-content" style="flex: 1;">
                                    ${item.content ? 
                                        `<img src="${item.content}" class="image-element" alt="Image">` :
                                        `<div style="padding: 20px; text-align: center; background: #f8f9fa; border-radius: 10px; margin: 10px;">
                                            <p>🖼️ Image en attente...</p>
                                            <button class="btn btn-secondary" onclick="selectImage('${item.id}')">Choisir une image</button>
                                        </div>`
                                    }
                                </div>
                                <div class="item-actions">
                                    <button class="action-btn" onclick="selectImage('${item.id}')" title="Changer">📁</button>
                                    <button class="action-btn" onclick="deleteItem('${item.id}')" title="Supprimer">🗑️</button>
                                </div>
                            </div>
                        </div>
                    `;
                    
                case 'file':
                    return `
                        <div class="checklist-item ${itemClass}" data-id="${item.id}">
                            <div class="item-header">
                                <span class="drag-handle">⋮⋮</span>
                                <div class="item-content" style="flex: 1;">
                                    ${item.content ? 
                                        `<div class="file-element">
                                            <div class="file-icon">${getFileIcon(item.fileName)}</div>
                                            <div>
                                                <div style="font-weight: 600;">${item.fileName}</div>
                                                <div style="font-size: 12px; color: #666;">${item.fileSize}</div>
                                            </div>
                                        </div>` :
                                        `<div style="padding: 20px; text-align: center; background: #f8f9fa; border-radius: 10px; margin: 10px;">
                                            <p>📎 Fichier en attente...</p>
                                            <button class="btn btn-secondary" onclick="selectFile('${item.id}')">Choisir un fichier</button>
                                        </div>`
                                    }
                                </div>
                                <div class="item-actions">
                                    <button class="action-btn" onclick="selectFile('${item.id}')" title="Changer">📁</button>
                                    <button class="action-btn" onclick="deleteItem('${item.id}')" title="Supprimer">🗑️</button>
                                </div>
                            </div>
                        </div>
                    `;
                    
                default:
                    return '';
            }
        }

        function renderStylePanel(itemId) {
            return `
                <div class="style-panel" id="stylePanel-${itemId}">
                    <div class="style-group">
                        <label>Couleur du texte</label>
                        <div class="color-picker">
                            <div class="color-option" style="background: #333" onclick="applyStyle('${itemId}', 'color', '#333')"></div>
                            <div class="color-option" style="background: #667eea" onclick="applyStyle('${itemId}', 'color', '#667eea')"></div>
                            <div class="color-option" style="background: #e74c3c" onclick="applyStyle('${itemId}', 'color', '#e74c3c')"></div>
                            <div class="color-option" style="background: #27ae60" onclick="applyStyle('${itemId}', 'color', '#27ae60')"></div>
                            <div class="color-option" style="background: #f39c12" onclick="applyStyle('${itemId}', 'color', '#f39c12')"></div>
                        </div>
                    </div>
                    <div class="style-group">
                        <label>Taille du texte</label>
                        <input type="range" class="style-input" min="12" max="32" value="16" 
                               oninput="applyStyle('${itemId}', 'fontSize', this.value + 'px')">
                    </div>
                    <div class="style-group">
                        <label>Style</label>
                        <div style="display: flex; gap: 5px;">
                            <button class="btn btn-secondary" onclick="applyStyle('${itemId}', 'fontWeight', 'bold')">B</button>
                            <button class="btn btn-secondary" onclick="applyStyle('${itemId}', 'fontStyle', 'italic')">I</button>
                            <button class="btn btn-secondary" onclick="applyStyle('${itemId}', 'textDecoration', 'underline')">U</button>
                        </div>
                    </div>
                    <div class="style-group">
                        <label>Arrière-plan</label>
                        <div class="color-picker">
                            <div class="color-option" style="background: transparent; border: 2px solid #ddd;" onclick="applyStyle('${itemId}', 'background', 'transparent')"></div>
                            <div class="color-option" style="background: #fff3cd" onclick="applyStyle('${itemId}', 'background', '#fff3cd')"></div>
                            <div class="color-option" style="background: #d4edda" onclick="applyStyle('${itemId}', 'background', '#d4edda')"></div>
                            <div class="color-option" style="background: #f8d7da" onclick="applyStyle('${itemId}', 'background', '#f8d7da')"></div>
                            <div class="color-option" style="background: #d1ecf1" onclick="applyStyle('${itemId}', 'background', '#d1ecf1')"></div>
                        </div>
                    </div>
                </div>
            `;
        }

        // Gestion des items
        function addTextItem() {
            const item = {
                id: Date.now().toString(),
                type: 'text',
                content: '',
                completed: false,
                style: {
                    color: '#333',
                    fontSize: '16px',
                    fontWeight: 'normal',
                    background: 'transparent'
                },
                createdAt: new Date().toISOString()
            };

            currentProject.items.push(item);
            saveProjects();
            renderWorkspace();
        }

        function addChecklistItem() {
            const item = {
                id: Date.now().toString(),
                type: 'checklist',
                content: '',
                completed: false,
                createdAt: new Date().toISOString()
            };

            currentProject.items.push(item);
            saveProjects();
            renderWorkspace();
        }

        function addImageItem() {
            const item = {
                id: Date.now().toString(),
                type: 'image',
                content: '',
                fileName: '',
                completed: false,
                createdAt: new Date().toISOString()
            };

            currentProject.items.push(item);
            saveProjects();
            renderWorkspace();
        }

        function addFileItem() {
            const item = {
                id: Date.now().toString(),
                type: 'file',
                content: '',
                fileName: '',
                fileSize: '',
                completed: false,
                createdAt: new Date().toISOString()
            };

            currentProject.items.push(item);
            saveProjects();
            renderWorkspace();
        }

        function updateItemContent(itemId, content) {
            const item = currentProject.items.find(item => item.id === itemId);
            if (item) {
                item.content = content;
                item.updatedAt = new Date().toISOString();
                currentProject.updatedAt = new Date().toISOString();
                saveProjects();
                loadProjects(); // Refresh project list to show updated progress
            }
        }

        function toggleItem(itemId) {
            const item = currentProject.items.find(item => item.id === itemId);
            if (item) {
                item.completed = !item.completed;
                item.updatedAt = new Date().toISOString();
                currentProject.updatedAt = new Date().toISOString();
                saveProjects();
                renderWorkspace();
                loadProjects(); // Refresh project list to show updated progress
            }
        }

        function deleteItem(itemId) {
            if (confirm('Supprimer cet élément ?')) {
                currentProject.items = currentProject.items.filter(item => item.id !== itemId);
                currentProject.updatedAt = new Date().toISOString();
                saveProjects();
                renderWorkspace();
                loadProjects();
            }
        }

        function deleteProject() {
            if (confirm(`Supprimer le projet "${currentProject.name}" ? Cette action est irréversible.`)) {
                projects = projects.filter(p => p.id !== currentProject.id);
                saveProjects();
                loadProjects();
                
                if (projects.length > 0) {
                    selectProject(projects[0].id);
                } else {
                    document.getElementById('workspace').innerHTML = `
                        <div class="empty-state">
                            <h3>🚀 Prêt à démarrer ?</h3>
                            <p>Crée ton premier projet ou sélectionne-en un existant pour commencer à organiser tes idées !</p>
                            <br>
                            <button class="btn btn-primary" onclick="showProjectModal()">Créer mon premier projet</button>
                        </div>
                    `;
                }
            }
        }

        // Gestion du style
        function showStylePanel(itemId, event) {
            event.stopPropagation();
            
            // Fermer tous les autres panneaux
            document.querySelectorAll('.style-panel').forEach(panel => {
                panel.classList.remove('active');
            });
            
            // Ouvrir le panneau pour cet item
            const panel = document.getElementById(`stylePanel-${itemId}`);
            panel.classList.add('active');
            
            // Fermer le panneau si on clique ailleurs
            setTimeout(() => {
                document.addEventListener('click', function closePanel(e) {
                    if (!panel.contains(e.target)) {
                        panel.classList.remove('active');
                        document.removeEventListener('click', closePanel);
                    }
                });
            }, 100);
        }

        function applyStyle(itemId, property, value) {
            const item = currentProject.items.find(item => item.id === itemId);
            if (item) {
                if (!item.style) item.style = {};
                item.style[property] = value;
                item.updatedAt = new Date().toISOString();
                currentProject.updatedAt = new Date().toISOString();
                saveProjects();
                renderWorkspace();
            }
        }

        // Gestion des fichiers
        function selectImage(itemId) {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/*';
            
            input.onchange = function(e) {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = function(e) {
                        const item = currentProject.items.find(item => item.id === itemId);
                        if (item) {
                            item.content = e.target.result;
                            item.fileName = file.name;
                            item.updatedAt = new Date().toISOString();
                            currentProject.updatedAt = new Date().toISOString();
                            saveProjects();
                            renderWorkspace();
                        }
                    };
                    reader.readAsDataURL(file);
                }
            };
            
            input.click();
        }

        function selectFile(itemId) {
            const input = document.createElement('input');
            input.type = 'file';
            
            input.onchange = function(e) {
                const file = e.target.files[0];
                if (file) {
                    const item = currentProject.items.find(item => item.id === itemId);
                    if (item) {
                        item.fileName = file.name;
                        item.fileSize = formatFileSize(file.size);
                        item.content = 'file-uploaded'; // Placeholder
                        item.updatedAt = new Date().toISOString();
                        currentProject.updatedAt = new Date().toISOString();
                        saveProjects();
                        renderWorkspace();
                    }
                }
            };
            
            input.click();
        }

        function getFileIcon(fileName) {
            if (!fileName) return '📄';
            
            const extension = fileName.split('.').pop().toLowerCase();
            const iconMap = {
                'pdf': '📕',
                'doc': '📘',
                'docx': '📘',
                'xls': '📗',
                'xlsx': '📗',
                'ppt': '📙',
                'pptx': '📙',
                'txt': '📄',
                'zip': '📦',
                'rar': '📦',
                'mp3': '🎵',
                'mp4': '🎬',
                'jpg': '🖼️',
                'jpeg': '🖼️',
                'png': '🖼️',
                'gif': '🖼️'
            };
            
            return iconMap[extension] || '📄';
        }

        function formatFileSize(bytes) {
            if (bytes === 0) return '0 Bytes';
            const k = 1024;
            const sizes = ['Bytes', 'KB', 'MB', 'GB'];
            const i = Math.floor(Math.log(bytes) / Math.log(k));
            return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
        }

        // Drag & Drop
        function initializeDragAndDrop() {
            const items = document.querySelectorAll('.checklist-item');
            
            items.forEach(item => {
                const dragHandle = item.querySelector('.drag-handle');
                
                dragHandle.addEventListener('mousedown', function(e) {
                    item.draggable = true;
                });
                
                item.addEventListener('dragstart', function(e) {
                    e.dataTransfer.setData('text/plain', item.dataset.id);
                    item.classList.add('dragging');
                });
                
                item.addEventListener('dragend', function(e) {
                    item.classList.remove('dragging');
                    item.draggable = false;
                });
                
                item.addEventListener('dragover', function(e) {
                    e.preventDefault();
                });
                
                item.addEventListener('drop', function(e) {
                    e.preventDefault();
                    const draggedId = e.dataTransfer.getData('text/plain');
                    const targetId = item.dataset.id;
                    
                    if (draggedId !== targetId) {
                        reorderItems(draggedId, targetId);
                    }
                });
            });
        }

        function reorderItems(draggedId, targetId) {
            const draggedIndex = currentProject.items.findIndex(item => item.id === draggedId);
            const targetIndex = currentProject.items.findIndex(item => item.id === targetId);
            
            if (draggedIndex !== -1 && targetIndex !== -1) {
                const draggedItem = currentProject.items.splice(draggedIndex, 1)[0];
                currentProject.items.splice(targetIndex, 0, draggedItem);
                
                currentProject.updatedAt = new Date().toISOString();
                saveProjects();
                renderWorkspace();
            }
        }

        // Recherche et filtrage
        function filterProjects(searchTerm) {
            const projectItems = document.querySelectorAll('.project-item');
            
            projectItems.forEach(item => {
                const title = item.querySelector('.project-title').textContent.toLowerCase();
                if (title.includes(searchTerm.toLowerCase())) {
                    item.style.display = 'block';
                } else {
                    item.style.display = 'none';
                }
            });
        }

        // Sauvegarde et chargement
        function saveProjects() {
            localStorage.setItem('projects', JSON.stringify(projects));
        }

        // Export et Import
        function exportProject() {
            if (!currentProject) return;
            
            const dataStr = JSON.stringify(currentProject, null, 2);
            const dataBlob = new Blob([dataStr], {type: 'application/json'});
            
            const link = document.createElement('a');
            link.href = URL.createObjectURL(dataBlob);
            link.download = `${currentProject.name}.json`;
            link.click();
        }

        function importProject() {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json';
            
            input.onchange = function(e) {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = function(e) {
                        try {
                            const importedProject = JSON.parse(e.target.result);
                            importedProject.id = Date.now().toString(); // Nouveau ID
                            importedProject.name += ' (Importé)';
                            
                            projects.push(importedProject);
                            saveProjects();
                            loadProjects();
                            selectProject(importedProject.id);
                        } catch (error) {
                            alert('Erreur lors de l\'importation du fichier.');
                        }
                    };
                    reader.readAsText(file);
                }
            };
            
            input.click();
        }

        // Raccourcis clavier
        document.addEventListener('keydown', function(e) {
            if (e.ctrlKey || e.metaKey) {
                switch(e.key) {
                    case 'n':
                        e.preventDefault();
                        showProjectModal();
                        break;
                    case 's':
                        e.preventDefault();
                        saveProjects();
                        break;
                    case 'e':
                        e.preventDefault();
                        if (currentProject) exportProject();
                        break;
                }
            }
        });

        // Fermer les modals avec Escape
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal').forEach(modal => {
                    modal.classList.remove('active');
                });
                document.querySelectorAll('.style-panel').forEach(panel => {
                    panel.classList.remove('active');
                });
            }
        });

        // Sauvegarde automatique
        setInterval(saveProjects, 30000); // Sauvegarde toutes les 30 secondes