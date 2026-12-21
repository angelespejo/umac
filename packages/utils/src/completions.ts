import {
	flattenSchemaCommands,
	type PluginSchema,
	type SchemaCommand,
} from './schema'

const sanitize = ( value: string ) => value.replace( /'/g, '\'\\\'\'' ).replace( /\n/g, ' ' )

const commandSummary = ( plugin: PluginSchema ) =>
	`${plugin.plugin}:${plugin.description.replace( /:/g, ' ' ).slice( 0, 80 )}`

const collectFlags = ( command?: SchemaCommand ) =>
	( command?.flags ?? [] ).flatMap( flag => [ `--${flag.name}`, ...flag.aliases ] )

const collectChildren = ( command?: SchemaCommand ) =>
	command?.commands?.flatMap( child => [ child.name, ...child.aliases ] ) ?? []

const renderZsh = ( schemas: PluginSchema[] ): string => {

	const lines = [
		'#compdef umac',
		'',
		'_umac() {',
		'  local -a commands',
		'  commands=(',
	]
	for ( const plugin of schemas )
		lines.push( `    '${sanitize( commandSummary( plugin ) )}'` )
	lines.push( '  )', '', '  if (( CURRENT == 2 )); then', '    _describe \'command\' commands', '    return', '  fi', '', '  case "${words[2]}" in' )

	for ( const plugin of schemas ) {

		const root        = {
			...plugin.commands[0],
			commands : plugin.commands,
		} as SchemaCommand
		const subcommands = collectChildren( root )
		const flags       = [ ...collectFlags( root ), ...flattenSchemaCommands( plugin ).flatMap( collectFlags ) ]

		lines.push( `    ${plugin.plugin})` )
		if ( subcommands.length ) lines.push( `      local -a subcommands; subcommands=(${subcommands.map( value => `'${sanitize( value )}'` ).join( ' ' )})` )
		lines.push( `      local -a flags; flags=(${[ ...new Set( flags ) ].map( value => `'${sanitize( value )}'` ).join( ' ' )})` )
		lines.push( '      _values "umac options" "${(@)subcommands}" "${(@)flags}"' )

		for ( const command of flattenSchemaCommands( plugin ) ) {

			const childCommands = collectChildren( command ).filter( name => !subcommands.includes( name ) )
			const commandFlags  = collectFlags( command )
			if ( !childCommands.length && !commandFlags.length ) continue

			lines.push( `      if [[ " ${'${words[*]:3}'} " == *" ${command.name} "* ]]; then` )
			if ( childCommands.length ) lines.push( `        _values "umac ${sanitize( command.name )}" ${childCommands.map( value => `'${sanitize( value )}'` ).join( ' ' )}` )
			if ( commandFlags.length ) lines.push( `        _values "umac flags" ${commandFlags.map( value => `'${sanitize( value )}'` ).join( ' ' )}` )
			lines.push( '      fi' )

		}

		lines.push( '      ;;' )

	}

	lines.push( '  esac', '}', '', 'compdef _umac umac', '' )
	return lines.join( '\n' )

}

const renderBash = ( schemas: PluginSchema[] ): string => {

	const lines = [
		'_umac_completions() {',
		'  local cur="${COMP_WORDS[COMP_CWORD]}"',
		'  local cmd="${COMP_WORDS[1]}"',
		'  local sub="${COMP_WORDS[2]}"',
		'  local opts=""',
		'',
		'  if [[ ${COMP_CWORD} -eq 1 ]]; then',
		`    opts="${schemas.map( plugin => plugin.plugin ).join( ' ' )}"`,
		'  else',
		'    case "${cmd}" in',
	]

	for ( const plugin of schemas ) {

		const commands  = plugin.commands.flatMap( command => [ command.name, ...command.aliases ] )
		const rootFlags = [ ...new Set( flattenSchemaCommands( plugin ).flatMap( collectFlags ) ) ]
		lines.push( `      ${plugin.plugin})` )
		lines.push( `        if [[ \${COMP_CWORD} -eq 2 ]]; then opts="${commands.join( ' ' )}"; else` )
		lines.push( `          case "\${sub}" in` )
		for ( const command of flattenSchemaCommands( plugin ) ) {

			const words = [ ...new Set( [ ...collectChildren( command ), ...collectFlags( command ) ] ) ]
			if ( !words.length || !command.name ) continue
			lines.push( `            ${command.name}) opts="${words.join( ' ' )}" ;;` )

		}
		lines.push( `            *) opts="${rootFlags.join( ' ' )}" ;;` )
		lines.push( '          esac' )
		lines.push( '        fi ;;' )

	}

	lines.push( '    esac', '  fi', '  COMPREPLY=( $(compgen -W "${opts}" -- "${cur}") )', '}', '', 'complete -F _umac_completions umac', '' )
	return lines.join( '\n' )

}

const renderFish = ( schemas: PluginSchema[] ): string => {

	const lines = [ '# fish completion for umac', '' ]
	for ( const plugin of schemas ) {

		lines.push( `complete -c umac -n "__fish_use_subcommand" -a "${plugin.plugin}" -d "${sanitize( plugin.description )}"` )
		for ( const command of plugin.commands )
			lines.push( `complete -c umac -n "__fish_seen_subcommand_from ${plugin.plugin}; and not __fish_seen_subcommand_from ${command.name}" -a "${command.name}" -d "${sanitize( command.description )}"` )

		const flags = [ ...new Set( flattenSchemaCommands( plugin ).flatMap( collectFlags ) ) ]
		for ( const flag of flags.filter( item => item.startsWith( '--' ) ) )
			lines.push( `complete -c umac -n "__fish_seen_subcommand_from ${plugin.plugin}" -l "${flag.slice( 2 )}"` )
		lines.push( '' )

	}
	return lines.join( '\n' )

}

/**
 * Generates shell completion source for zsh, bash or fish.
 *
 * @param   {'zsh' | 'bash' | 'fish'} shell   - Target shell.
 * @param   {PluginSchema[]}          schemas - Plugin command schemas.
 * @returns {string}                          Completion script.
 */
export const generateCompletions = (
	shell: 'zsh' | 'bash' | 'fish',
	schemas: PluginSchema[],
): string => {

	if ( shell === 'zsh' ) return renderZsh( schemas )
	if ( shell === 'bash' ) return renderBash( schemas )
	if ( shell === 'fish' ) return renderFish( schemas )
	throw new Error( `Unsupported shell: ${String( shell )}. Use zsh, bash or fish.` )

}
