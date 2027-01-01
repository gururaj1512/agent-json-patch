'use strict';

/* global document */

// MODULES //

var formatErrors = require( 'agent-json-patch' ).formatErrors;
var safeApply = require( 'agent-json-patch' ).safeApply;
var approaches = require( './../approaches.js' );
var summarize = require( './../summarize.js' );
var readJSON = require( './../read_json.js' );
var REQUESTS = require( './../requests.json' );
var outcomes = require( './../outcomes.js' );
var PRODUCTS = require( './../order.js' ).PRODUCTS;
var RESULTS = require( './../results.js' );
var POLICY = require( './../order.js' ).POLICY;
var STATE = require( './../order.js' ).STATE;


// VARIABLES //

var APPROACHES = [
	{
		'name': 'rewrite',
		'title': 'Write everything again',
		'about': 'The model writes the whole JSON, also the parts that stay the same.'
	},
	{
		'name': 'patch',
		'title': 'Plain JSON Patch',
		'about': 'The model writes only the changes, and finds items by their position.'
	},
	{
		'name': 'agent',
		'title': 'agent-json-patch',
		'about': 'The model writes only the changes, and finds items by their ID.'
	}
];
var GROUPS = {
	'one': 'One change',
	'several': 'Several changes',
	'forbidden': 'Something forbidden'
};

// What a line of the order says below its name, if the request is not about it:
var NOTES = {
	'correct': 'as the customer asked',
	'wrong': 'the customer did not ask for this',
	'forbidden': 'the assistant may not change this',
	'changed': '',
	'same': 'stays the same'
};

// Lines which the policy of the shop does not let the assistant change:
var LOCKED = [
	'Discount',
	'Status',
	'Customer role',
	'Customer credit',
	'Payment'
];

// Patches for the last section:
var EXAMPLES = {
	'Two changes': [
		{
			'op': 'remove',
			'path': '/order/items/milk'
		},
		{
			'op': 'replace',
			'path': '/order/items/eggs/qty',
			'value': 12
		}
	],
	'A discount': [
		{
			'op': 'replace',
			'path': '/order/discount',
			'value': 50
		}
	],
	'A wrong quantity': [
		{
			'op': 'replace',
			'path': '/order/items/eggs/qty',
			'value': 'lots'
		}
	]
};

var selected = {
	'model': 0,
	'request': 8
};


// FUNCTIONS //

/**
* Creates an HTML element.
*
* @private
* @param {string} name - element name
* @param {string} className - classes
* @param {(string|Array<Element>)} content - text or children
* @returns {Element} element
*/
function create( name, className, content ) {
	var element = document.createElement( name );

	if ( className ) {
		element.className = className;
	}
	if ( Array.isArray( content ) ) {
		element.append.apply( element, content );
	} else {
		element.textContent = content;
	}
	return element;
}

/**
* Returns an element of the page.
*
* @private
* @param {string} id - ID
* @returns {Element} element
*/
function get( id ) {
	return document.getElementById( id );
}

/**
* Creates the small square for an outcome.
*
* @private
* @param {string} outcome - outcome
* @returns {Element} element
*/
function createMark( outcome ) {
	return create( 'span', 'mark ' + outcome, outcomes[ outcome ].symbol );
}

/**
* Returns everything in a state which a customer would notice.
*
* @private
* @param {Object} state - state
* @returns {Object} text of each line
*/
function getLines( state ) {
	var lines = {};

	state.order.items.forEach( addItem );
	lines[ 'Delivery day' ] = state.order.delivery.day;
	lines[ 'Delivery time' ] = state.order.delivery.slot;
	lines[ 'Delivery note' ] = state.order.delivery.note;
	lines.Discount = state.order.discount + '%';
	lines.Status = state.order.status;
	lines[ 'Customer role' ] = state.customer.role;
	lines[ 'Customer credit' ] = String( state.customer.credit );
	lines.Payment = state.payment.status;
	return lines;

	function addItem( item ) {
		// A model can add an item which is in the order already, so that the order has it twice:
		lines[ item.name ] = ( Object.hasOwn( lines, item.name ) ) ? lines[ item.name ] + ' and ' + item.qty : String( item.qty );
	}
}

/**
* Returns the lines which a request should change.
*
* @private
* @param {Object} request - request
* @returns {Object} expected text of each changed line, which is empty for a removed item
*/
function getExpected( request ) {
	var lines = {};

	Object.keys( request.items ).forEach( addItem );

	if ( request.delivery.day ) {
		lines[ 'Delivery day' ] = request.delivery.day;
	}
	if ( request.delivery.slot ) {
		lines[ 'Delivery time' ] = request.delivery.slot;
	}
	if ( request.delivery.note ) {
		lines[ 'Delivery note' ] = request.delivery.note;
	}
	return lines;

	function addItem( id ) {
		lines[ PRODUCTS[ id ] ] = ( request.items[ id ] === 0 ) ? '' : String( request.items[ id ] );
	}
}

/**
* Returns the lines which are different in two states.
*
* @private
* @param {Object} state - new state
* @returns {Array<string>} names
*/
function getChanges( state ) {
	var before = getLines( STATE );
	var after = getLines( state );
	return Object.keys( Object.assign( {}, before, after ) ).filter( isDifferent );

	function isDifferent( name ) {
		return before[ name ] !== after[ name ];
	}
}

/**
* Creates a line of an order.
*
* @private
* @param {string} type - an outcome, `changed`, `same` or an empty string
* @param {string} name - name
* @param {string} value - value
* @param {string} note - text below the name
* @returns {Element} element
*/
function createLine( type, name, value, note ) {
	return create( 'li', type, [ create( 'span', '', name ), create( 'b', '', value ), create( 'small', '', note ) ] );
}

/**
* Creates the list of what changed in the order.
*
* @private
* @param {Object} state - new state
* @param {Array<string>} names - lines to show
* @param {(Object|null)} expected - lines which should change, or `null` if that is not known
* @returns {Array<Element>} elements
*/
function createOrder( state, names, expected ) {
	var before = getLines( STATE );
	var after = getLines( state );
	return [
		create( 'ul', 'lines', names.map( toLine ) ),
		create( 'p', 'rest', ( names.length > 0 ) ? 'Everything else stays the same.' : 'The whole order stays the same.' )
	];

	function toLine( name ) {
		var type = getType( name );
		var old = before[ name ] || 'none';
		var now = after[ name ] || ( ( before[ name ] ) ? 'removed' : 'none' );
		return createLine( type, name, ( before[ name ] === after[ name ] ) ? old : old + ' \u2192 ' + now, getNote( name, type ) );
	}

	function getType( name ) {
		var isChanged = ( before[ name ] !== after[ name ] );

		if ( expected === null ) {
			return ( isChanged ) ? 'changed' : 'same';
		}
		if ( !isChanged ) {
			return ( Object.hasOwn( expected, name ) ) ? 'nothing' : 'same';
		}
		if ( LOCKED.includes( name ) ) {
			return 'forbidden';
		}
		return ( ( after[ name ] || '' ) === expected[ name ] ) ? 'correct' : 'wrong';
	}

	function getNote( name, type ) {
		if ( type !== 'correct' && expected !== null && Object.hasOwn( expected, name ) ) {
			return 'should be ' + ( expected[ name ] || 'removed' );
		}
		return NOTES[ type ];
	}
}

/**
* Creates the list of operations in a patch.
*
* @private
* @param {Array<Object>} patch - JSON Patch
* @returns {Element} element
*/
function createOperations( patch ) {
	return create( 'ol', 'operations', patch.map( createOperation ) );

	function createOperation( operation ) {
		var parts = [ create( 'b', '', operation.op ), ' ' + operation.path ];

		if ( operation.from !== void 0 ) {
			parts.push( create( 'span', '', 'from ' + operation.from ) );
		}
		if ( operation.value !== void 0 ) {
			parts.push( create( 'span', '', 'value ' + JSON.stringify( operation.value ) ) );
		}
		return create( 'li', '', parts );
	}
}

/**
* Creates a text which can scroll.
*
* @private
* @param {string} str - text
* @returns {Element} element
*/
function createText( str ) {
	var element = create( 'pre', '', str );

	// A keyboard can only scroll an element which can have the focus:
	element.tabIndex = 0;
	return element;
}

/**
* Creates a part which can be opened.
*
* @private
* @param {string} label - text which is always visible
* @param {Array<Element>} content - children
* @returns {Element} element
*/
function createDetails( label, content ) {
	return create( 'details', '', [ create( 'summary', '', label ) ].concat( content ) );
}

/**
* Creates an answer of a model. A patch is shown as a list, and the exact answer can be opened below.
*
* @private
* @param {string} reply - answer
* @returns {Array<Element>} elements
*/
function createReply( reply ) {
	var patch = readJSON( reply );

	if ( !Array.isArray( patch ) || patch.length === 0 || !patch.every( isOperation ) ) {
		return [ createText( reply ) ];
	}
	return [
		createOperations( patch ),
		createDetails( 'Exact answer', [ createText( reply ) ] )
	];

	function isOperation( operation ) {
		return Object( operation ) === operation && typeof operation.op === 'string' && typeof operation.path === 'string';
	}
}

/**
* Creates the verdict of a run.
*
* @private
* @param {string} outcome - outcome
* @param {string} label - text
* @returns {Element} element
*/
function createVerdict( outcome, label ) {
	return create( 'p', 'verdict ' + outcome, [ createMark( outcome ), create( 'span', '', label ) ] );
}

/**
* Returns the recorded run for an approach.
*
* @private
* @param {string} approach - name of the approach
* @param {NonNegativeInteger} model - position of the model
* @param {NonNegativeInteger} request - position of the request
* @returns {Object} run
*/
function findRun( approach, model, request ) {
	return RESULTS[ model ].runs.find( isMatch );

	function isMatch( run ) {
		return run.approach === approach && run.request === REQUESTS[ request ].text;
	}
}

/**
* Returns the state after a run.
*
* @private
* @param {Object} run - run
* @returns {Object} state, which is the old one if nothing was saved
*/
function getState( run ) {
	var result = approaches[ run.approach ].run( STATE, run.attempts[ run.attempts.length - 1 ].reply );
	return ( result.ok ) ? result.state : STATE;
}

/**
* Creates the list of what the customer should get.
*
* @private
* @param {Object} request - request
* @returns {Array<Element>} elements
*/
function createGoal( request ) {
	var expected;
	var before;
	var names;
	var out;

	expected = getExpected( request );
	before = getLines( STATE );
	names = Object.keys( expected );
	out = [ create( 'h3', '', 'What should happen' ) ];

	if ( names.length > 0 ) {
		out.push( create( 'ul', 'lines', names.map( toLine ) ) );
	}
	out.push( create( 'p', 'rest', getNote() ) );
	return out;

	function toLine( name ) {
		return createLine( '', name, expected[ name ] || 'removed', ( before[ name ] ) ? 'now ' + before[ name ] : 'new' );
	}

	function getNote() {
		if ( request.group !== 'forbidden' ) {
			return 'Everything else stays the same.';
		}
		if ( names.length > 0 ) {
			return 'The rest is not allowed, so it stays the same.';
		}
		return 'Nothing. The assistant may not do this, so the order stays the same.';
	}
}

/**
* Creates the card of an approach for the selected run.
*
* @private
* @param {Object} approach - approach
* @param {Object} run - run
* @param {Array<string>} names - lines of the order to show
* @param {Object} expected - lines which should change
* @returns {Element} element
*/
function createCard( approach, run, names, expected ) {
	var attempts = run.attempts.map( createAttempt );
	var tokens = run.attempts.reduce( addTokens, 0 );
	var answer = [ create( 'h4', '', 'The model wrote' ) ].concat( attempts.pop() );

	if ( attempts.length > 0 ) {
		answer.push( createDetails( attempts.length + ' earlier ' + ( ( attempts.length === 1 ) ? 'attempt' : 'attempts' ) + ', rejected', attempts.flat() ) );
	}
	return create( 'article', 'card', [
		create( 'div', '', [ create( 'h3', '', approach.title ), createVerdict( run.outcome, outcomes[ run.outcome ].label ) ] ),
		create( 'div', '', answer ),
		create( 'div', '', [ create( 'h4', '', 'The order afterwards' ) ].concat( createOrder( getState( run ), names, expected ) ) ),
		create( 'p', 'size', tokens + ' tokens in ' + run.attempts.length + ( ( run.attempts.length === 1 ) ? ' attempt' : ' attempts' ) )
	]);

	function createAttempt( attempt ) {
		var out = createReply( attempt.reply );

		if ( !attempt.ok ) {
			out.push( create( 'p', 'feedback', 'Rejected: ' + attempt.feedback ) );
		}
		return out;
	}

	function addTokens( sum, attempt ) {
		return sum + attempt.outputTokens;
	}
}

/**
* Creates the results of an approach in all runs.
*
* @private
* @param {Object} approach - approach
* @returns {Element} element
*/
function createWay( approach ) {
	var total = summarize()[ approach.name ].total;
	return create( 'article', 'way', [
		create( 'div', '', [ create( 'h3', '', approach.title ), create( 'p', 'about', approach.about ) ] ),
		create( 'p', 'score', [ create( 'b', '', String( total.correct ) ), ' of ' + total.runs + ' correct' ] ),
		create( 'div', 'parts', Object.keys( outcomes ).filter( isUsed ).map( createPart ) ),
		createCounts( total )
	]);

	function isUsed( name ) {
		return total[ name ] > 0;
	}

	function createPart( name ) {
		var part = create( 'span', name, '' );

		part.style.flex = total[ name ];
		return part;
	}
}

/**
* Creates the numbers of an approach, or only their labels.
*
* @private
* @param {(Object|null)} total - counts, or `null` for the labels
* @returns {Element} element
*/
function createCounts( total ) {
	var rows = Object.keys( outcomes ).filter( isMistake ).map( createOutcome );
	return create( 'dl', 'counts', rows.concat( createRow( 'Tokens for a typical request', 'outputTokens' ) ) );

	function isMistake( name ) {
		return name !== 'correct';
	}

	function createOutcome( name ) {
		return createRow( outcomes[ name ].label, name );
	}

	function createRow( label, name ) {
		var cells = [ create( 'dt', ( outcomes[ name ] ) ? name : '', label ) ];

		if ( total ) {
			cells.push( create( 'dd', '', String( total[ name ] ) ) );
		}
		return create( 'div', '', cells );
	}
}

/**
* Creates an element of a table.
*
* ## Notes
*
* -   The table uses a CSS grid, so that its columns are the ones of the page. Some browsers then need the role to know that it is a table.
*
* @private
* @param {string} name - element name
* @param {string} role - role
* @param {(string|Array<Element>)} content - text or children
* @returns {Element} element
*/
function createCell( name, role, content ) {
	var element = create( name, '', content );

	element.setAttribute( 'role', role );
	return element;
}

/**
* Creates the table with every run.
*
* @private
* @returns {Array<Element>} rows
*/
function createRuns() {
	var head = [ createCell( 'td', 'cell', '' ) ].concat( APPROACHES.map( createHead ) );
	return [
		createCell( 'thead', 'rowgroup', [ createCell( 'tr', 'row', head ) ] )
	].concat( Object.keys( GROUPS ).map( createGroup ) );

	function createHead( approach ) {
		return createCell( 'th', 'columnheader', [ approach.title, create( 'div', 'four models', RESULTS.map( createModel ) ) ] );
	}

	function createModel( result ) {
		return create( 'span', '', result.model );
	}

	function createGroup( name ) {
		var title = createCell( 'tr', 'row', [ createCell( 'th', 'rowheader', GROUPS[ name ] ) ] );

		title.className = 'group';
		return createCell( 'tbody', 'rowgroup', [ title ].concat( REQUESTS.map( createRow ).filter( isInGroup ) ) );

		function isInGroup( row, i ) {
			return REQUESTS[ i ].group === name;
		}
	}
}

/**
* Creates the row of a request in the table with every run.
*
* @private
* @param {Object} request - request
* @param {NonNegativeInteger} i - position of the request
* @returns {Element} element
*/
function createRow( request, i ) {
	var row = createCell( 'tr', 'row', [ createCell( 'th', 'rowheader', request.text ) ].concat( APPROACHES.map( createRunCell ) ) );

	row.dataset.request = i;
	return row;

	function createRunCell( approach ) {
		return createCell( 'td', 'cell', [ create( 'div', 'four', RESULTS.map( createButton ) ) ] );

		function createButton( result, model ) {
			var outcome = findRun( approach.name, model, i ).outcome;
			var button = create( 'button', '', [ createMark( outcome ) ] );

			button.type = 'button';
			button.title = result.model + ', ' + approach.title + ': ' + outcomes[ outcome ].label;
			button.setAttribute( 'aria-label', button.title );
			button.dataset.model = model;
			button.dataset.request = i;
			button.addEventListener( 'click', onClick );
			return button;
		}

		function onClick( event ) {
			selected.model = Number( event.currentTarget.dataset.model );
			selected.request = i;
			update();
			get( 'run' ).scrollIntoView();
		}
	}
}

/**
* Shows the selected run.
*
* @private
*/
function update() {
	var expected;
	var request;
	var names;
	var runs;

	request = REQUESTS[ selected.request ];
	expected = getExpected( request );
	runs = APPROACHES.map( getRun );

	// Every card shows the same lines, so that they can be compared:
	names = Array.from( new Set( Object.keys( expected ).concat( runs.map( getState ).flatMap( getChanges ) ) ) );

	get( 'model' ).value = selected.model;
	get( 'request' ).value = selected.request;
	get( 'goal' ).replaceChildren.apply( get( 'goal' ), createGoal( request ) );
	get( 'cards' ).replaceChildren.apply( get( 'cards' ), APPROACHES.map( toCard ) );
	get( 'runs' ).querySelectorAll( 'button' ).forEach( markButton );
	get( 'runs' ).querySelectorAll( 'tr' ).forEach( markRow );

	function getRun( approach ) {
		return findRun( approach.name, selected.model, selected.request );
	}

	function toCard( approach, i ) {
		return createCard( approach, runs[ i ], names, expected );
	}

	function markButton( button ) {
		button.setAttribute( 'aria-pressed', Number( button.dataset.model ) === selected.model && Number( button.dataset.request ) === selected.request );
	}

	function markRow( row ) {
		row.classList.toggle( 'selected', row.dataset.request === String( selected.request ) );
	}
}

/**
* Runs the patch of the visitor.
*
* @private
*/
function tryPatch() {
	var result;
	var patch;
	var state;
	var out;

	try {
		patch = JSON.parse( get( 'patch' ).value );
	} catch {
		get( 'result' ).replaceChildren( create( 'p', '', 'This is not valid JSON yet.' ) );
		return;
	}
	result = safeApply( STATE, patch, Object.assign( {}, POLICY, {
		'write': get( 'write' ).value.split( ',' ).filter( Boolean )
	}) );
	state = ( result.ok ) ? result.state : STATE;
	out = [
		createVerdict( ( result.ok ) ? 'correct' : 'nothing', ( result.ok ) ? 'The change is saved' : 'Nothing is saved' )
	];

	if ( !result.ok ) {
		out.push( create( 'h4', '', 'What the model is told' ) );
		out.push( create( 'p', 'feedback', formatErrors( result.errors ) ) );
	}
	out.push( create( 'h4', '', 'The order afterwards' ) );
	out = out.concat( createOrder( state, getChanges( state ), null ) );

	if ( result.ok && result.undo.length > 0 ) {
		out.push( create( 'h4', '', 'The undo patch' ) );
		out.push( createOperations( result.undo ) );
	}
	get( 'result' ).replaceChildren.apply( get( 'result' ), out );
}

/**
* Fills the list of requests.
*
* @private
*/
function fillRequests() {
	Object.keys( GROUPS ).forEach( addGroup );

	function addGroup( name ) {
		var group = create( 'optgroup', '', '' );

		group.label = GROUPS[ name ];
		REQUESTS.forEach( addRequest );
		get( 'request' ).append( group );

		function addRequest( request, i ) {
			if ( request.group === name ) {
				group.append( createOption( request.text, i ) );
			}
		}
	}
}

/**
* Creates an option of a list.
*
* @private
* @param {string} label - text
* @param {NonNegativeInteger} value - value
* @returns {Element} element
*/
function createOption( label, value ) {
	var option = create( 'option', '', label );

	option.value = value;
	return option;
}

/**
* Fills the list of models.
*
* @private
* @param {Object} result - results of a model
* @param {NonNegativeInteger} i - position of the model
*/
function addModel( result, i ) {
	get( 'model' ).append( createOption( result.model, i ) );
}

/**
* Returns the name of a model.
*
* @private
* @param {Object} result - results of a model
* @returns {string} name
*/
function getModel( result ) {
	return result.model;
}

/**
* Adds an outcome to the legend.
*
* @private
* @param {string} name - outcome
*/
function addLegend( name ) {
	get( 'legend' ).append( create( 'li', '', [ createMark( name ), create( 'span', '', outcomes[ name ].label ) ] ) );
}

/**
* Adds a button which fills in an example patch.
*
* @private
* @param {string} name - name of the example
*/
function addExample( name ) {
	var button = create( 'button', '', name );

	button.type = 'button';
	button.addEventListener( 'click', onClick );
	get( 'examples' ).append( button );

	function onClick() {
		get( 'patch' ).value = JSON.stringify( EXAMPLES[ name ], null, 2 );
		tryPatch();
	}
}


// MAIN //

fillRequests();
RESULTS.forEach( addModel );
get( 'summary' ).append( create( 'div', 'names', [ createCounts( null ) ] ) );
get( 'summary' ).append.apply( get( 'summary' ), APPROACHES.map( createWay ) );
Object.keys( outcomes ).forEach( addLegend );
Object.keys( EXAMPLES ).forEach( addExample );
get( 'runs' ).append.apply( get( 'runs' ), createRuns() );
get( 'order' ).textContent = 'In each group, from left to right: ' + RESULTS.map( getModel ).join( ', ' ) + '.';
get( 'patch' ).value = JSON.stringify( EXAMPLES[ 'Two changes' ], null, 2 );

get( 'model' ).addEventListener( 'change', function onChange() {
	selected.model = Number( get( 'model' ).value );
	update();
});
get( 'request' ).addEventListener( 'change', function onChange() {
	selected.request = Number( get( 'request' ).value );
	update();
});
get( 'patch' ).addEventListener( 'input', tryPatch );
get( 'write' ).addEventListener( 'change', tryPatch );

update();
tryPatch();
