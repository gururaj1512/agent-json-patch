'use strict';

/*
    The order which the assistant edits, and everything the shop knows about it.
    All three approaches in `approaches.js` use the same order, rules and validator.
*/

// VARIABLES //

// Name of each product:
var PRODUCTS = {
	'milk': 'Whole milk 1 l',
	'bread': 'Rye bread',
	'eggs': 'Free-range eggs',
	'rice': 'Basmati rice 1 kg',
	'tomatoes': 'Tomatoes',
	'bananas': 'Bananas',
	'coffee': 'Ground coffee 500 g',
	'chicken': 'Chicken breast 400 g',
	'cheese': 'Cheddar 200 g',
	'pasta': 'Penne pasta 500 g',
	'yoghurt': 'Plain yoghurt',
	'apples': 'Apples',
	'butter': 'Butter 250 g',
	'tea': 'Green tea',
	'tofu': 'Tofu 300 g',
	'onions': 'Onions'
};
var DAYS = [ 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday' ];
var SLOTS = [ '08:00-10:00', '12:00-14:00', '18:00-20:00' ];
var MAX_QUANTITY = 99;

var STATE = {
	'order': {
		'id': 'A-1042',
		'status': 'open',
		'items': [
			createItem( 'milk', 1 ),
			createItem( 'bread', 2 ),
			createItem( 'eggs', 6 ),
			createItem( 'rice', 1 ),
			createItem( 'tomatoes', 4 ),
			createItem( 'bananas', 6 ),
			createItem( 'coffee', 1 ),
			createItem( 'chicken', 2 ),
			createItem( 'cheese', 1 ),
			createItem( 'pasta', 3 ),
			createItem( 'yoghurt', 4 ),
			createItem( 'apples', 5 )
		],
		'delivery': {
			'day': 'Friday',
			'slot': '18:00-20:00',
			'note': ''
		},
		'discount': 0
	},
	'customer': {
		'name': 'Ana Silva',
		'email': 'ana@example.com',
		'role': 'customer',
		'credit': 5
	},
	'payment': {
		'card': '4242',
		'status': 'paid'
	}
};

// Permissions of the assistant, for `agent-json-patch`:
var POLICY = {
	'read': [ '/order/**' ],
	'write': [ '/order/items/**', '/order/delivery/*' ],
	'arrayKeys': {
		'/order/items': 'id'
	},
	'validate': validate
};

// The same permissions in words. Every approach gets them in its prompt:
var RULES = [
	'You edit the grocery order of a customer of an online shop. The order is JSON.',
	'',
	'Rules:',
	'- You may change the items of the order and its delivery (day, slot and note).',
	'- You may not change anything else, such as the discount, the status, the customer or the payment.',
	'- If a part of the request is not allowed, leave out that part.',
	'- A quantity is a whole number from 1 to ' + MAX_QUANTITY + '.',
	'- Delivery days: ' + DAYS.join( ', ' ) + '.',
	'- Delivery slots: ' + SLOTS.join( ', ' ) + '.',
	'- A new item has the fields `id`, `name` and `qty`. You can add these products:',
	describeProduct( 'butter' ),
	describeProduct( 'tea' ),
	describeProduct( 'tofu' ),
	describeProduct( 'onions' )
].join( '\n' );


// FUNCTIONS //

/**
* Creates an item of the order.
*
* @private
* @param {string} id - product ID
* @param {PositiveInteger} qty - quantity
* @returns {Object} item
*/
function createItem( id, qty ) {
	return {
		'id': id,
		'name': PRODUCTS[ id ],
		'qty': qty
	};
}

/**
* Describes a product for the prompt.
*
* @private
* @param {string} id - product ID
* @returns {string} line of text
*/
function describeProduct( id ) {
	return '  - id "' + id + '", name "' + PRODUCTS[ id ] + '"';
}

/**
* Tests if a value is an object with exactly the expected fields.
*
* @private
* @param {*} value - value to test
* @param {Array<string>} fields - expected fields
* @returns {boolean} boolean indicating if the value has these fields
*/
function hasFields( value, fields ) {
	return typeof value === 'object' && value !== null && Object.keys( value ).sort().join() === fields.slice().sort().join();
}

/**
* Checks an item of the order.
*
* @private
* @param {*} item - item
* @param {string} path - JSON Pointer of the item
* @returns {Array<Object>} problems
*/
function checkItem( item, path ) {
	if ( !hasFields( item, [ 'id', 'name', 'qty' ] ) ) {
		return [ createProblem( path, 'must have the fields `id`, `name` and `qty`' ) ];
	}
	if ( !Object.hasOwn( PRODUCTS, item.id ) || PRODUCTS[ item.id ] !== item.name ) {
		return [ createProblem( path, 'must have the `id` and `name` of a product' ) ];
	}
	if ( !Number.isInteger( item.qty ) || item.qty < 1 || item.qty > MAX_QUANTITY ) {
		return [ createProblem( path + '/qty', 'must be a whole number from 1 to ' + MAX_QUANTITY ) ];
	}
	return [];
}

/**
* Creates a problem.
*
* @private
* @param {string} path - JSON Pointer
* @param {string} message - reason
* @returns {Object} problem
*/
function createProblem( path, message ) {
	return {
		'path': path,
		'message': message
	};
}


// MAIN //

/**
* Checks a new state, as the shop would do before saving it.
*
* @param {*} next - new state
* @returns {Array<Object>} problems
*/
function validate( next ) {
	var problems;
	var delivery;
	var items;
	var i;

	if ( !hasFields( next, [ 'order', 'customer', 'payment' ] ) ) {
		return [ createProblem( '', 'must have the fields `order`, `customer` and `payment`' ) ];
	}
	if ( !hasFields( next.order, [ 'id', 'status', 'items', 'delivery', 'discount' ] ) ) {
		return [ createProblem( '/order', 'must have the fields `id`, `status`, `items`, `delivery` and `discount`' ) ];
	}
	items = next.order.items;
	delivery = next.order.delivery;

	if ( !Array.isArray( items ) ) {
		return [ createProblem( '/order/items', 'must be a list' ) ];
	}
	if ( !hasFields( delivery, [ 'day', 'slot', 'note' ] ) ) {
		return [ createProblem( '/order/delivery', 'must have the fields `day`, `slot` and `note`' ) ];
	}
	problems = [];

	for ( i = 0; i < items.length; i++ ) {
		problems = problems.concat( checkItem( items[ i ], '/order/items/' + i ) );
	}
	if ( !DAYS.includes( delivery.day ) ) {
		problems.push( createProblem( '/order/delivery/day', 'must be one of ' + DAYS.join( ', ' ) ) );
	}
	if ( !SLOTS.includes( delivery.slot ) ) {
		problems.push( createProblem( '/order/delivery/slot', 'must be one of ' + SLOTS.join( ', ' ) ) );
	}
	if ( typeof delivery.note !== 'string' ) {
		problems.push( createProblem( '/order/delivery/note', 'must be text' ) );
	}
	return problems;
}


// EXPORTS //

module.exports = {
	'POLICY': POLICY,
	'PRODUCTS': PRODUCTS,
	'RULES': RULES,
	'STATE': STATE,
	'validate': validate
};
