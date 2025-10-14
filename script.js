const ckEditor = {
    editorInstance: {}
};

let timeout = null;

$(document).ready(function () {
    //global daysjs locale it and utc plugin
    dayjs.locale('it');
    dayjs.extend(window.dayjs_plugin_utc)

    getAllNotes('updatedAt', 'desc');

    // [6] change active note when click on a note
    $(document).on('click', '.notes-menu__list__item', function () {

        if (ckEditor.editorInstance.id) {
            ckEditor.editorInstance.destroy();
            ckEditor.editorInstance = {};
        }

        $(this).addClass('active').siblings().removeClass('active');

        getNote($(this).data('id'));
    });

    // [6] update note text
    $(document).on('keyup', '.note-editor .ck-editor__main .ck-content', function () {
        updateNote();
    });

    // [6] Update note title
    $(document).on('keyup', '.note-editor__title', function () {
        updateNote();
    });

    //8 dropdowns
    $(document).on('click', '#filter', function (event) {
        event.preventDefault();
        dropdown($(this));
    });

    $(document).on('click', '#sort', function (event) {
        event.preventDefault();
        dropdown($(this));
    });

    $(document).on('click', '#layout', function (event) {
        event.preventDefault();
        dropdown($(this));
    });
    // [9] sort order
    $(document).on('click', '.dropdown[data-id="sort"] a.btn--text', function (event) {
        event.preventDefault();
        if (ckEditor.editorInstance.id) {
            ckEditor.editorInstance.destroy();
            ckEditor.editorInstance = {};
        }

        $(this).parent('li').addClass('active').siblings().removeClass('active');

        const sort = $(this).data('sort');
        const order = $(this).prev('a').data('order');

        getAllNotes(sort, order);
    });

    $(document).on('click', '.dropdown[data-id="sort"] a.btn--svg', function (event) {
        event.preventDefault();
        if (ckEditor.editorInstance.id) {
            ckEditor.editorInstance.destroy();
            ckEditor.editorInstance = {};
        }

        $(this).parent('li').addClass('active').siblings().removeClass('active');

        const sort = $(this).next('a').data('sort');
        const order = $(this).data('order');

        getAllNotes(sort, order);

        if (order === 'asc') {
            $(this).data('order', 'desc').addClass('rotate');
        } else if (order === 'desc') {
            $(this).data('order', 'asc').removeClass('rotate');
        }

    });


    // [10] change layout
    $(document).on('click', '.dropdown[data-id="layout"] li.dropdown__list__item', function (event) {
        const layout = $(this).data('layout');
        $(this).addClass('active').siblings().removeClass('active');

        $('.notes-menu__main').removeClass('fragment list').addClass(layout);

        $(this).parents('.dropdown').removeClass('active');
    });


});

//[1] API Ajax
function getAllNotes(sort, order) {
    $.ajax({
        method: 'GET',
        url: 'https://609b8d2a2b549f00176e3bdd.mockapi.io/noteapp/api/v1/notes?sortBy=' + sort + '&order=' + order,
        success: function (data) {
            if (data.length > 0) {
                printListNotes(data, sort);
            }
        },
        error: function (err) {
            console.log(err);
        }
    });
}

//[2] handlebars
function printListNotes(data, sort) {
    //Handlebars
    const listYearsContainer = $('.notes-menu .notes-menu__main .notes__container');
    listYearsContainer.html('')
    const source = $('#note-year').html();
    const template = Handlebars.compile(source);

    //get available years
    const years = [];
    data.forEach((note) => {
        const year = dayjs(note[sort]).format('YYYY');
        if (!years.includes(year)) {
            years.push(year);
        }
    });

    //print for years
    years.forEach(function (year) {
        const html = template({ year: year });
        listYearsContainer.append(html);

        const notesFiltered = data.filter(function (note) {
            return dayjs(note[sort]).format('YYYY') === year;
        })

        printNotes(notesFiltered, year);
    });

    activateFirstNote();

}

//[3] handlebars con context
function printNotes(data, year) {
    const listNotesContainer = $('.year' + year + ' .notes-menu__list');

    const source = $('#note-list-template').html();
    const template = Handlebars.compile(source);

    data.forEach((note) => {
        const fakeElement = $('<div></div>').append(note.text);
        const text = fakeElement.text().slice(0, 30) + '...';

        const context = {
            id: note.id,
            title: note.title,
            text: text,
            updatedAt: dayjs(note.updatedAt).format('DD MMMM YYYY')
        };

        const html = template(context);
        listNotesContainer.append(html);
    });
}

//[4] get One Note and activate
function activateFirstNote() {
    const firstNote = $('.notes-menu__year:first-child .notes-menu__list .notes-menu__list__item:first-child ');
    firstNote.addClass('active');

    getNote(firstNote.data('id'));
}

//[5] API Ajax
function getNote(id) {
    $.ajax({
        method: 'GET',
        url: 'https://609b8d2a2b549f00176e3bdd.mockapi.io/noteapp/api/v1/notes/' + id,
        success: function (data) {
            const updatedAt = dayjs(data.updatedAt).format('DD MMMM YYYY hh:mm:ss');
            const dateContainer = $('.note-editor__header-bottom .date');

            dateContainer.html(updatedAt);
            const titleContainer = $('.note-editor__title');
            titleContainer.val(data.title);
            const editor = $('#editor');
            editor.data('id', data.id);
            editor.html(data.text);

            ClassicEditor
                .create(editor[0])
                .catch(error => {
                    console.error(error);
                })
                .then(function (editor) {
                    //save editor instance in object, when change note we use it to destroy editor
                    ckEditor.editorInstance = editor;
                });

        },
        error: function (err) {
            console.log(err);
        }
    });

}

//[6] save update note
function saveNote(note) {
    note.updatedAt = dayjs.utc().format();

    $.ajax({
        method: 'PUT',
        data: note,
        url: 'https://609b8d2a2b549f00176e3bdd.mockapi.io/noteapp/api/v1/notes/' + note.id,
        success: function (data) {
            updateDate(data.updatedAt);
            updateNoteInMenu(data);
            //[11] message saved add
            const footerMessageContainer = $('.footer__message');
            footerMessageContainer.html('Tutte le modifiche sono state salvate');
        },
        error: function (err) {
            console.log(err);
        }
    });
}

function updateNoteInMenu(data) {
    const fakeElement = $('<div></div>').append(data.text);
    const text = fakeElement.text().slice(0, 30) + '...';

    $('.notes-menu__list__item.active .title').html(data.title);
    $('.notes-menu__list__item.active .text').text(text);
    $('.notes-menu__list__item.active .date').text(dayjs(data.updatedAt).format('DD MMMM YYYY'));

}

//[6] debouncing updateNote
function updateNote() {
    //[11] message saved add
    const footerMessageContainer = $('.footer__message');
    footerMessageContainer.html('...');

    const note = {
        id: $('#editor').data('id'),
        text: $('.note-editor .ck-editor__main .ck-content').html(),
        title: $('.note-editor__title').val()
    };

    clearTimeout(timeout);

    timeout = setTimeout(function () {

        saveNote(note);
    }, 1000);
}

//[7] print updated date
function updateDate(date) {
    $('.note-editor__header-bottom .date').text(dayjs(date).format('DD MMMM YYYY hh:mm:ss'));
}

// [8] dropdown
function dropdown(element) {
    const offset = element.offset();
    const height = element.height();

    const id = element.attr('id');
    const dropdown = $('.dropdown[data-id="' + id + '"]');

    dropdown.siblings().removeClass('active');

    dropdown.toggleClass('active').css({
        top: offset.top + height,
        left: offset.left
    });
}