export const DISPLAY_SCRIPT = `
ObjC.import('Foundation');
ObjC.import('AppKit');
ObjC.import('CoreGraphics');

function isNil( value ) {
	return !value || ( typeof value.isNil === 'function' && value.isNil() );
}
function round2( value ) {
	return Math.round( value * 100 ) / 100;
}
function clamp( value, min, max ) {
	return Math.max( min, Math.min( max, value ) );
}
var displayServicesBound = false;
function bindDisplayServices() {
	if ( displayServicesBound ) return true;
	try {
		var bundle = $.NSBundle.bundleWithPath( '/System/Library/PrivateFrameworks/DisplayServices.framework' );
		if ( !isNil( bundle ) ) bundle.load;
		ObjC.bindFunction( 'DisplayServicesCanChangeBrightness', [ 'bool', [ 'uint32' ] ] );
		ObjC.bindFunction( 'DisplayServicesGetBrightness', [ 'int', [ 'uint32', 'float*' ] ] );
		ObjC.bindFunction( 'DisplayServicesSetBrightness', [ 'int', [ 'uint32', 'float' ] ] );
		displayServicesBound = true;
		return true;
	}
	catch ( error ) {
		return false;
	}
}
function getDisplays() {
	var screens = $.NSScreen.screens;
	var mainScreen = $.NSScreen.mainScreen;
	var canBind = bindDisplayServices();
	var displays = [];
	for ( var i = 0; i < Number( screens.count ); i++ ) {
		var screen = screens.objectAtIndex( i );
		var description = screen.deviceDescription;
		var number = description ? description.objectForKey( 'NSScreenNumber' ) : null;
		var id = isNil( number ) ? null : Number( ObjC.unwrap( number ) );
		var controllable = false;
		var brightness = null;
		if ( canBind && id !== null ) {
			try {
				controllable = Boolean( $.DisplayServicesCanChangeBrightness( id ) );
			}
			catch ( error ) {
				controllable = false;
			}
			if ( controllable ) {
				var value = Ref();
				var status = $.DisplayServicesGetBrightness( id, value );
				if ( status === 0 && value[0] !== undefined ) brightness = Number( value[0] );
			}
		}
		var frame = screen.frame;
		var name = isNil( screen.localizedName ) ? null : ObjC.unwrap( screen.localizedName );
		displays.push( {
			index        : i,
			id           : id,
			name         : typeof name === 'string' ? name : null,
			main         : mainScreen ? Boolean( screen.isEqual( mainScreen ) ) : i === 0,
			width        : Math.round( Number( frame.size.width ) ),
			height       : Math.round( Number( frame.size.height ) ),
			controllable : controllable,
			brightness   : brightness,
			percent      : brightness === null ? null : round2( brightness * 100 ),
		} );
	}
	return displays;
}
function selectDisplay( displays, index ) {
	var target = null;
	if ( index !== null && index !== undefined ) {
		if ( !Number.isInteger( index ) || index < 0 || index >= displays.length )
			throw new Error( 'Display index out of range: ' + index + '. Available displays: 0-' + ( displays.length - 1 ) );
		target = displays[index];
	}
	else {
		for ( var i = 0; i < displays.length; i++ ) {
			if ( displays[i].main ) {
				target = displays[i];
				break;
			}
		}
		if ( !target && displays.length ) target = displays[0];
	}
	if ( !target ) throw new Error( 'No display was found.' );
	if ( !target.controllable )
		throw new Error( 'Brightness control is not available for display ' + target.index + ( target.name ? ' (' + target.name + ')' : '' ) + '.' );
	return target;
}
function readBrightness( display ) {
	var value = Ref();
	var status = $.DisplayServicesGetBrightness( display.id, value );
	if ( status !== 0 || value[0] === undefined )
		throw new Error( 'Could not read brightness for display ' + display.index + '.' );
	var brightness = Number( value[0] );
	display.brightness = brightness;
	display.percent = round2( brightness * 100 );
	return display;
}
function writeBrightness( display, brightness ) {
	var status = $.DisplayServicesSetBrightness( display.id, brightness );
	if ( status !== 0 ) throw new Error( 'Could not set brightness for display ' + display.index + ' (status ' + status + ').' );
	return readBrightness( display );
}
function brightnessResult( display ) {
	return {
		display    : display,
		brightness : display.brightness,
		percent    : display.percent,
	};
}
function loadKeyboardClient() {
	var bundle = $.NSBundle.bundleWithPath( '/System/Library/PrivateFrameworks/CoreBrightness.framework' );
	if ( !isNil( bundle ) ) bundle.load;
	var clientClass = $.NSClassFromString( 'KeyboardBrightnessClient' );
	if ( !clientClass ) throw new Error( 'Keyboard backlight control is not available on this macOS version.' );
	var client = clientClass.alloc.init;
	if ( isNil( client ) ) throw new Error( 'Could not initialize the keyboard backlight client.' );
	return client;
}
function getKeyboardIds( client ) {
	var raw = null;
	try {
		raw = client.copyKeyboardBacklightIDs;
	}
	catch ( error ) {
		raw = null;
	}
	if ( !raw || typeof raw.count === 'undefined' ) {
		try {
			raw = client.copyKeyboardBacklightIDs();
		}
		catch ( error ) {
			raw = null;
		}
	}
	var ids = [];
	if ( raw && typeof raw.count !== 'undefined' ) {
		for ( var i = 0; i < Number( raw.count ); i++ ) {
			var item = raw.objectAtIndex( i );
			var id = Number( item.unsignedLongLongValue );
			if ( !isNaN( id ) ) ids.push( id );
		}
	}
	return ids;
}
function keyboardInfo( client, id ) {
	var brightness = Number( client.brightnessForKeyboard( id ) );
	if ( !isFinite( brightness ) || brightness < 0 )
		throw new Error( 'Could not read brightness for keyboard ' + id + '.' );
	var autoBrightness = false;
	try {
		autoBrightness = Boolean( client.isAutoBrightnessEnabledForKeyboard( id ) );
	}
	catch ( error ) {}
	return {
		id,
		brightness,
		percent      : round2( brightness * 100 ),
		autoBrightness,
	};
}
function getAllKeyboards() {
	var client = loadKeyboardClient();
	var ids = getKeyboardIds( client );
	if ( !ids.length ) throw new Error( 'No backlit keyboard was found on this Mac.' );
	var keyboards = [];
	for ( var i = 0; i < ids.length; i++ ) keyboards.push( keyboardInfo( client, ids[i] ) );
	return keyboards;
}
function selectKeyboardIds( client, id ) {
	var ids = getKeyboardIds( client );
	if ( !ids.length ) throw new Error( 'No backlit keyboard was found on this Mac.' );
	if ( id !== null && id !== undefined ) {
		if ( ids.indexOf( id ) === -1 )
			throw new Error( 'Keyboard not found: ' + id + '. Available keyboards: ' + ids.join( ', ' ) );
		return [ id ];
	}
	return ids;
}
function loadBlueLightClient() {
	var bundle = $.NSBundle.bundleWithPath( '/System/Library/PrivateFrameworks/CoreBrightness.framework' );
	if ( !isNil( bundle ) ) bundle.load;
	var clientClass = $.NSClassFromString( 'CBBlueLightClient' );
	if ( !clientClass ) throw new Error( 'Night Shift is not available on this macOS version.' );
	var client = clientClass.alloc.init;
	if ( isNil( client ) ) throw new Error( 'Could not initialize the Night Shift client.' );
	return client;
}
function loadTrueToneClient() {
	var bundle = $.NSBundle.bundleWithPath( '/System/Library/PrivateFrameworks/CoreBrightness.framework' );
	if ( !isNil( bundle ) ) bundle.load;
	var clientClass = $.NSClassFromString( 'CBTrueToneClient' );
	if ( !clientClass ) throw new Error( 'True Tone is not available on this Mac.' );
	var client = clientClass.alloc.init;
	if ( isNil( client ) ) throw new Error( 'Could not initialize the True Tone client.' );
	return client;
}
function getNightShift() {
	var client = loadBlueLightClient();
	var strength = null;
	try {
		var ref = Ref();
		var ok = client.getStrength( ref );
		if ( ok && typeof ref[0] === 'number' ) strength = round2( ref[0] * 100 );
	}
	catch ( error ) {}
	return { strengthPercent: strength };
}
function setNightShift( options ) {
	var client = loadBlueLightClient();
	if ( typeof options.enabled === 'boolean' ) {
		var okEnabled = client.setEnabled( options.enabled );
		if ( !okEnabled ) throw new Error( 'Could not ' + ( options.enabled ? 'enable' : 'disable' ) + ' Night Shift.' );
	}
	if ( typeof options.strength === 'number' ) {
		var okStrength = client.setStrengthCommit( clamp( options.strength, 0, 1 ), true );
		if ( !okStrength ) throw new Error( 'Could not set Night Shift strength.' );
	}
	return getNightShift();
}
function run( argv ) {
	var action = argv[0];
	var options = JSON.parse( argv[1] || '{}' );
	if ( action === 'nightshift:get' ) return JSON.stringify( getNightShift() );
	if ( action === 'nightshift:set' ) return JSON.stringify( setNightShift( options ) );
	if ( action === 'truetone:set' ) {
		var client = loadTrueToneClient();
		if ( typeof client.setEnabled !== 'function' ) throw new Error( 'True Tone control is not supported by this macOS version.' );
		var ok = client.setEnabled( Boolean( options.enabled ) );
		return JSON.stringify( { enabled: Boolean( options.enabled ), applied: Boolean( ok ) } );
	}
	if ( action === 'list' ) {
		var displays = getDisplays();
		var keyboards = [];
		try {
			keyboards = getAllKeyboards();
		}
		catch ( error ) {
			keyboards = [];
		}
		return JSON.stringify( {
			displays,
			keyboards,
		} );
	}
	if ( action === 'brightness:get' || action === 'brightness:set' || action === 'brightness:increase' || action === 'brightness:decrease' ) {
		var displays = getDisplays();
		var display = selectDisplay( displays, options.display );
		if ( action === 'brightness:get' ) return JSON.stringify( brightnessResult( readBrightness( display ) ) );
		if ( action === 'brightness:set' ) {
			if ( typeof options.value !== 'number' || !isFinite( options.value ) )
				throw new Error( 'Invalid brightness value.' );
			return JSON.stringify( brightnessResult( writeBrightness( display, clamp( options.value, 0, 1 ) ) ) );
		}
		var current = readBrightness( display );
		var step = typeof options.step === 'number' ? options.step : 10;
		var delta = ( action === 'brightness:increase' ? 1 : -1 ) * step / 100;
		return JSON.stringify( brightnessResult( writeBrightness( current, clamp( current.brightness + delta, 0, 1 ) ) ) );
	}
	if ( action === 'keyboard:get' || action === 'keyboard:set' || action === 'keyboard:auto' ) {
		var client = loadKeyboardClient();
		if ( action === 'keyboard:get' ) {
			var ids = selectKeyboardIds( client, options.id );
			return JSON.stringify( { keyboard: keyboardInfo( client, ids[0] ) } );
		}
		var targetIds = selectKeyboardIds( client, options.id );
		if ( action === 'keyboard:set' ) {
			if ( typeof options.value !== 'number' || !isFinite( options.value ) )
				throw new Error( 'Invalid keyboard brightness value.' );
			var value = clamp( options.value, 0, 1 );
			for ( var i = 0; i < targetIds.length; i++ ) client.setBrightnessForKeyboard( value, targetIds[i] );
		}
		else if ( action === 'keyboard:auto' ) {
			var enabled = Boolean( options.enabled );
			for ( var j = 0; j < targetIds.length; j++ ) client.enableAutoBrightnessForKeyboard( enabled, targetIds[j] );
		}
		var updated = [];
		for ( var k = 0; k < targetIds.length; k++ ) updated.push( keyboardInfo( client, targetIds[k] ) );
		return JSON.stringify( { keyboards: updated } );
	}
	throw new Error( 'Unknown display action: ' + action );
}
`
