document.addEventListener('DOMContentLoaded', () => {
    const creatorSection = document.getElementById('creator-section');
    const gameSection = document.getElementById('game-section');
    const wordbankSection = document.getElementById('wordbank-section');
    const puzzleForm = document.getElementById('puzzle-form');
    const previewButton = document.getElementById('preview-button');
    const homeButton = document.getElementById('home-button');
    const puzzleGrid = document.getElementById('puzzle-grid');
    const wordListDisplay = document.getElementById('word-list-display');
    const themeSwitch = document.getElementById('checkbox');

    // 主题切换功能
    const themeSelect = document.getElementById('theme-select');

    const setTheme = (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        themeSelect.value = theme;
    };

    // 加载保存的主题
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
        setTheme(savedTheme);
    }

    themeSelect.addEventListener('change', (e) => {
        setTheme(e.target.value);
    });

    // 单词库管理相关元素
    const wordbankSelect = document.getElementById('wordbank-select');
    const wordbankSelectGame = document.getElementById('wordbank-select-game');
    const wordbankWords = document.getElementById('wordbank-words');
    const wordList = document.getElementById('word-list');
    const newWordbankButton = document.getElementById('new-wordbank-button');
    const renameWordbankButton = document.getElementById('rename-wordbank-button');
    const deleteWordbankButton = document.getElementById('delete-wordbank-button');
    const saveWordbankButton = document.getElementById('save-wordbank-button');
    const manageWordbankButton = document.getElementById('manage-wordbank-button');
    const backToCreatorButton = document.getElementById('back-to-creator-button');

    let currentWords = [];
    let foundWords = new Set();
    let selectedCells = [];
    let gridSize = { width: 0, height: 0 };
    let wordbanks = JSON.parse(localStorage.getItem('wordbanks')) || {
        'default': '示例单词1\n示例单词2\n示例单词3'
    };

    // 更新单词库选择框
    const updateWordbankSelects = () => {
        const wordbanksArray = Object.keys(wordbanks);
        [wordbankSelect, wordbankSelectGame].forEach(select => {
            select.innerHTML = '';
            wordbanksArray.forEach(name => {
                const option = document.createElement('option');
                option.value = name;
                option.textContent = name;
                select.appendChild(option);
            });
        });
    };

    // 保存单词库到本地存储
    const saveWordbanks = () => {
        localStorage.setItem('wordbanks', JSON.stringify(wordbanks));
        updateWordbankSelects();
    };

    // 加载单词库内容
    const loadWordbankContent = () => {
        const selectedWordbank = wordbankSelect.value;
        wordbankWords.value = wordbanks[selectedWordbank] || '';
    };

    // 更新游戏创建器中的单词列表
    const updateGameWordList = () => {
        const selectedWordbank = wordbankSelectGame.value;
        wordList.value = wordbanks[selectedWordbank] || '';
    };

    // 生成随机字母
    const generateRandomLetter = () => {
        const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        return letters[Math.floor(Math.random() * letters.length)];
    };

    // 检查位置是否在网格内
    const isValidPosition = (x, y) => {
        return x >= 0 && x < gridSize.width && y >= 0 && y < gridSize.height;
    };

    // 获取方向的增量
    const getDirectionDeltas = (orientation) => {
        const deltas = {
            'horizontal': [1, 0],
            'horizontal-back': [-1, 0],
            'vertical': [0, 1],
            'vertical-up': [0, -1]
        };
        return deltas[orientation];
    };

    // 检查是否形成有效的直线
    const checkValidLine = (startCell, currentCell) => {
        const dx = currentCell.dataset.x - startCell.dataset.x;
        const dy = currentCell.dataset.y - startCell.dataset.y;
        
        // 检查是否为水平或垂直
        return dx === 0 || dy === 0;
    };

    // 检查是否在有效路径上
    const isOnValidPath = (startCell, currentCell, lastCell) => {
        const startX = parseInt(startCell.dataset.x);
        const startY = parseInt(startCell.dataset.y);
        const currentX = parseInt(currentCell.dataset.x);
        const currentY = parseInt(currentCell.dataset.y);
        const lastX = parseInt(lastCell.dataset.x);
        const lastY = parseInt(lastCell.dataset.y);

        // 计算方向向量
        const dx = currentX - startX;
        const dy = currentY - startY;

        // 确定移动类型（水平或垂直）
        const moveType = {
            isHorizontal: dy === 0,
            isVertical: dx === 0
        };

        // 检查当前单元格与上一个单元格是否相邻
        const isAdjacent = Math.abs(currentX - lastX) <= 1 && Math.abs(currentY - lastY) <= 1 &&
                          !(Math.abs(currentX - lastX) === 0 && Math.abs(currentY - lastY) === 0);
        if (!isAdjacent) return false;

        // 计算移动方向
        const direction = {
            x: Math.sign(dx),
            y: Math.sign(dy)
        };

        // 检查当前移动是否与整体方向一致
        const currentDirection = {
            x: Math.sign(currentX - lastX),
            y: Math.sign(currentY - lastY)
        };

        const isDirectionConsistent = (
            currentDirection.x === direction.x || currentDirection.x === 0) &&
            (currentDirection.y === direction.y || currentDirection.y === 0
        );

        if (!isDirectionConsistent) return false;

        // 根据移动类型验证路径
        if (moveType.isHorizontal) {
            return currentY === startY;
        }
        if (moveType.isVertical) {
            return currentX === startX;
        }


        return false;
    };

    // 尝试放置单词
    const tryPlaceWord = (grid, word, orientation) => {
        const [dx, dy] = getDirectionDeltas(orientation);
        const attempts = 100;

        for (let attempt = 0; attempt < attempts; attempt++) {
            const startX = Math.floor(Math.random() * gridSize.width);
            const startY = Math.floor(Math.random() * gridSize.height);

            let canPlace = true;
            let positions = [];
            positions.orientation = orientation;

            // 检查是否可以放置单词
            for (let i = 0; i < word.length; i++) {
                const x = startX + dx * i;
                const y = startY + dy * i;

                if (!isValidPosition(x, y) || 
                    (grid[y][x] !== '' && grid[y][x] !== word[i])) {
                    canPlace = false;
                    break;
                }
                positions.push([x, y]);
            }

            if (canPlace) {
                // 放置单词
                positions.forEach(([x, y], i) => {
                    grid[y][x] = word[i];
                });
                return true;
            }
        }
        return false;
    };

    // 生成拼图
    const generatePuzzle = (words, orientations) => {
        // 创建空网格
        const grid = Array(gridSize.height).fill().map(() => 
            Array(gridSize.width).fill(''));

        // 放置单词
        words.forEach(word => {
            const orientation = orientations[Math.floor(Math.random() * orientations.length)];
            tryPlaceWord(grid, word, orientation);
        });

        // 填充空格
        for (let y = 0; y < gridSize.height; y++) {
            for (let x = 0; x < gridSize.width; x++) {
                if (grid[y][x] === '') {
                    grid[y][x] = generateRandomLetter();
                }
            }
        }

        return grid;
    };

    // 创建网格单元格
    const createGridCell = (letter, x, y) => {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.textContent = letter;
        cell.dataset.x = x;
        cell.dataset.y = y;

        cell.addEventListener('mousedown', () => {
            selectedCells = [cell];
            cell.classList.add('selected');
        });

        cell.addEventListener('mouseenter', () => {
            if (selectedCells.length > 0) {
                const lastCell = selectedCells[selectedCells.length - 1];
                if (lastCell !== cell) {
                    // 检查是否形成有效的直线
                    const isValidLine = checkValidLine(selectedCells[0], cell);
                    // 检查新的单元格是否在有效路径上
                    const isOnPath = isOnValidPath(selectedCells[0], cell, lastCell);
                    
                    if (isValidLine && isOnPath) {
                        selectedCells.push(cell);
                        cell.classList.add('selected');
                    }
                }
            }
        });

        return cell;
    };

    // 显示网格
    const displayGrid = (grid) => {
        puzzleGrid.style.gridTemplateColumns = `repeat(${gridSize.width}, 1fr)`;
        puzzleGrid.innerHTML = '';

        for (let y = 0; y < gridSize.height; y++) {
            for (let x = 0; x < gridSize.width; x++) {
                const cell = createGridCell(grid[y][x], x, y);
                puzzleGrid.appendChild(cell);
            }
        }
    };

    // 显示单词列表
    const displayWordList = (words) => {
        wordListDisplay.innerHTML = '';
        words.forEach(word => {
            const wordElement = document.createElement('div');
            wordElement.className = 'word';
            wordElement.textContent = word;
            if (foundWords.has(word)) {
                wordElement.classList.add('found');
            }
            wordListDisplay.appendChild(wordElement);
        });
    };

    // 获取选中的单词
    const getSelectedWord = () => {
        return selectedCells.map(cell => cell.textContent).join('');
    };

    // 检查是否找到单词
    const checkWord = () => {
        const selectedWord = getSelectedWord();
        const reversedWord = selectedWord.split('').reverse().join('');

        if (currentWords.includes(selectedWord)) {
            foundWords.add(selectedWord);
            const orientation = getWordOrientation(selectedCells);
            selectedCells.forEach(cell => {
                cell.classList.add('found');
                cell.classList.add(orientation);
            });
            displayWordList(currentWords);
            return true;
        } else if (currentWords.includes(reversedWord)) {
            foundWords.add(reversedWord);
            const orientation = getWordOrientation(selectedCells);
            selectedCells.forEach(cell => {
                cell.classList.add('found');
                cell.classList.add(orientation);
            });
            displayWordList(currentWords);
            return true;
        }
        return false;
    };

    // 获取单词方向
    const getWordOrientation = (cells) => {
        if (cells.length < 2) return 'horizontal';
        
        const firstCell = cells[0];
        const lastCell = cells[cells.length - 1];
        const dx = lastCell.dataset.x - firstCell.dataset.x;
        const dy = lastCell.dataset.y - firstCell.dataset.y;
        
        if (dx > 0 && dy === 0) return 'horizontal';
        if (dx < 0 && dy === 0) return 'horizontal-back';
        if (dx === 0 && dy > 0) return 'vertical';
        if (dx === 0 && dy < 0) return 'vertical-up';
        if (dx > 0 && dy > 0) return 'diagonal';
        if (dx > 0 && dy < 0) return 'diagonal-up';
        if (dx < 0 && dy > 0) return 'diagonal-back';
        if (dx < 0 && dy < 0) return 'diagonal-up-back';
        
        return 'horizontal';
    };

    // 清除选中状态
    const clearSelection = () => {
        selectedCells.forEach(cell => {
            if (!cell.classList.contains('found')) {
                cell.classList.remove('selected');
            }
        });
        selectedCells = [];
    };

    // 处理鼠标抬起事件
    document.addEventListener('mouseup', () => {
        if (selectedCells.length > 0) {
            if (!checkWord()) {
                clearSelection();
            }
            selectedCells = [];
        }
    });

    // 预览按钮点击事件
    previewButton.addEventListener('click', () => {
        const width = parseInt(document.getElementById('width').value);
        const height = parseInt(document.getElementById('height').value);
        const wordList = document.getElementById('word-list').value
            .toUpperCase()
            .split('\n')
            .map(word => word.trim())
            .filter(word => word.length > 0);

        const selectedOrientations = Array.from(document.querySelectorAll('input[name="orientation"]:checked'))
            .map(input => input.value);

        if (wordList.length === 0 || selectedOrientations.length === 0) {
            alert('请输入单词并选择至少一个方向');
            return;
        }

        gridSize = { width, height };
        currentWords = wordList;
        foundWords.clear();

        const grid = generatePuzzle(wordList, selectedOrientations);
        displayGrid(grid);
        displayWordList(wordList);

        creatorSection.classList.remove('active');
        gameSection.classList.add('active');
    });

    // 返回按钮点击事件
    const backButton = document.getElementById('back-button');
    if (backButton) {
        backButton.addEventListener('click', () => {
            gameSection.classList.remove('active');
            creatorSection.classList.add('active');
        });
    }

    // 返回首页按钮点击事件
    homeButton.addEventListener('click', () => {
        // 重置游戏状态
        currentWords = [];
        foundWords.clear();
        selectedCells = [];
        gridSize = { width: 0, height: 0 };
        
        // 清空表单
        puzzleForm.reset();
        
        // 切换界面
        gameSection.classList.remove('active');
        creatorSection.classList.add('active');
    });

    // 单词库管理事件处理
    newWordbankButton.addEventListener('click', () => {
        const name = prompt('请输入新单词库名称：');
        if (name && !wordbanks[name]) {
            wordbanks[name] = '';
            saveWordbanks();
            wordbankSelect.value = name;
            loadWordbankContent();
        } else if (wordbanks[name]) {
            alert('该单词库名称已存在');
        }
    });

    renameWordbankButton.addEventListener('click', () => {
        const oldName = wordbankSelect.value;
        const newName = prompt('请输入新名称：');
        if (newName && !wordbanks[newName]) {
            wordbanks[newName] = wordbanks[oldName];
            delete wordbanks[oldName];
            saveWordbanks();
            wordbankSelect.value = newName;
        } else if (wordbanks[newName]) {
            alert('该单词库名称已存在');
        }
    });

    deleteWordbankButton.addEventListener('click', () => {
        const name = wordbankSelect.value;
        if (name === 'default') {
            alert('默认单词库不能删除');
            return;
        }
        if (confirm(`确定要删除单词库「${name}」吗？`)) {
            delete wordbanks[name];
            saveWordbanks();
            wordbankSelect.value = 'default';
            loadWordbankContent();
        }
    });

    saveWordbankButton.addEventListener('click', () => {
        const name = wordbankSelect.value;
        wordbanks[name] = wordbankWords.value;
        saveWordbanks();
        alert('保存成功');
    });

    manageWordbankButton.addEventListener('click', () => {
        creatorSection.classList.remove('active');
        wordbankSection.classList.add('active');
        loadWordbankContent();
    });

    backToCreatorButton.addEventListener('click', () => {
        wordbankSection.classList.remove('active');
        creatorSection.classList.add('active');
    });

    wordbankSelect.addEventListener('change', loadWordbankContent);
    wordbankSelectGame.addEventListener('change', updateGameWordList);

    // 初始化
    updateWordbankSelects();
    updateGameWordList();
});